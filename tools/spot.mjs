// Settled screenshots of chosen sections: node tools/spot.mjs outDir width height id[:offsetVh] ...
import { chromium } from 'playwright';
const [,, out, w, h, ...ids] = process.argv;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await (await browser.newContext({ viewport: { width: +w, height: +h } })).newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto(process.env.PM_URL ?? 'http://localhost:4317/', { waitUntil: 'networkidle' });
await page.waitForTimeout(2500);
for (const spec of ids) {
  const [id, off = '0'] = spec.split(':');
  await page.evaluate(([id, off]) => { const el = document.getElementById(id); window.scrollTo(0, el.getBoundingClientRect().top + scrollY + innerHeight * Number(off)); }, [id, off]);
  await page.waitForTimeout(3500);
  const ow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  await page.screenshot({ path: `${out}/${w}_${id}_${off}.jpg`, type: 'jpeg', quality: 72 });
  console.log(spec, ow > 0 ? 'OVERFLOW ' + ow : 'ok');
}
console.log('pageerrors', errs);
await browser.close();
