// Visual QA: scrolls the whole page in steps and saves screenshots; reports console errors and horizontal overflow.
import { chromium } from 'playwright';
const [,, out, w = '1440', h = '900', steps = '40', extra = ''] = process.argv;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, reducedMotion: extra === 'reduced' ? 'reduce' : 'no-preference' });
const page = await ctx.newPage();
const errs = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
await page.goto('http://localhost:4317/', { waitUntil: 'networkidle' });
await page.waitForTimeout(3000);
const H = await page.evaluate(() => document.documentElement.scrollHeight);
const n = +steps;
for (let i = 0; i <= n; i++) {
  const y = Math.round((H - +h) * i / n);
  await page.evaluate((y) => window.scrollTo(0, y), y);
  await page.waitForTimeout(1300);
  const info = await page.evaluate(() => ({ ow: document.documentElement.scrollWidth - innerWidth, active: document.querySelector('.hd-label')?.textContent }));
  await page.screenshot({ path: `${out}/${String(i).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 70 });
  console.log(i, y, info.active, info.ow > 0 ? 'OVERFLOW ' + info.ow : '');
}
console.log('height', H, 'errors', errs.length); errs.slice(0, 20).forEach((e) => console.log(e));
await browser.close();
