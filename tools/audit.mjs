// Final audit: clipped text in overflow-hidden headings, horizontal overflow, header overlap, console errors.
import { chromium } from 'playwright';
const out = process.argv[2];
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [w, h] of [[390, 844], [844, 390], [820, 1180], [1280, 720], [1366, 768], [1440, 900], [1920, 1080]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto('http://localhost:4317/', { waitUntil: 'networkidle' }); await p.waitForTimeout(2000);
  // settle every reveal: scroll to the end so all toggles have played
  const H = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += h * 2) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(120); }
  await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(2500);
  const res = await p.evaluate(() => {
    const bad = [];
    for (const el of document.querySelectorAll('.f-mark, .wb-tl, .t-line, .st-m, .en-n, .ar-n, .lp-t, .ch-name, .h2, .h1x, .pg-n, .ts-n, .ev-rate')) {
      if (el.scrollWidth > el.clientWidth + 1) bad.push(el.className + ' "' + el.textContent.slice(0, 20) + '" ' + el.scrollWidth + '>' + el.clientWidth);
      const r = el.getBoundingClientRect(); if (r.width && (r.right > innerWidth + 1 || r.left < -1)) bad.push('offscreen ' + el.className + ' ' + Math.round(r.left) + '..' + Math.round(r.right));
    }
    const ft = document.querySelector('.ft').getBoundingClientRect();
    return { bad, ow: document.documentElement.scrollWidth - innerWidth, footerBottom: Math.round(ft.bottom), vh: innerHeight };
  });
  await p.screenshot({ path: `${out}/end_${w}.jpg`, type: 'jpeg', quality: 70 });
  console.log(w + 'x' + h, JSON.stringify(res), 'errors', errs.length, errs.slice(0, 3).join(' | '));
  await p.close();
}
await b.close();
