import { chromium } from 'playwright';
const out = process.argv[2];
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [vp, w, h] of [['desk', 1440, 900], ['mob', 390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  for (const c of ['picker', 'a', 'b', 'c']) {
    await p.goto('http://localhost:4317/' + (c === 'picker' ? '' : '#/' + c));
    await p.waitForTimeout(7000);
    await p.screenshot({ path: `${out}/hero-${vp}-${c}.png`, timeout: 90000 }).catch((e) => console.log(c, e.message.split('\n')[0]));
  }
  await p.close();
}
await b.close();  process.exit(0);
