// Screenshots of the concept previews (desktop + mobile). Usage: node tools/shoot.mjs <outDir>
import { chromium } from 'playwright';
const out = process.argv[2] || 'shots-review';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
for (const [vp, w, h] of [['desk', 1440, 900], ['mob', 390, 844]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('console', (m) => m.type() === 'error' && errors.push(`${vp} ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`${vp} ${e.message}`));
  for (const c of ['', 'a', 'b', 'c']) {
    await page.goto(`http://localhost:4317/${c ? '#/' + c : ''}`);
    await page.waitForTimeout(c ? 4500 : 800);
    await page.screenshot({ path: `${out}/${vp}-${c || 'picker'}-0.png`, timeout: 90000 }).catch((e) => errors.push('shot ' + e.message.split('\n')[0]));
    if (!c) continue;
    const ids = await page.$$eval('section[id]', (s) => s.map((x) => x.id));
    for (const [k, id] of ids.slice(1).entries()) {
      await page.evaluate((i) => document.getElementById(i).scrollIntoView(), id);
      await page.waitForTimeout(1800);
      await page.screenshot({ path: `${out}/${vp}-${c}-${k + 1}.png`, timeout: 90000 }).catch((e) => errors.push('shot ' + e.message.split('\n')[0]));
    }
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/${vp}-${c}-foot.png`, timeout: 90000 }).catch((e) => errors.push('shot ' + e.message.split('\n')[0]));
  }
  await page.close();
}
await browser.close();

console.log(errors.length ? errors.join('\n') : 'no console errors');
process.exit(0);
