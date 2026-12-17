// Converts raw Unity captures (passed as a source folder) into web assets under public/media.
// usage: node tools/process-media.mjs <captureRoot>
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
const src = process.argv[2];
if (!src) { console.error('usage: node tools/process-media.mjs <captureRoot>'); process.exit(1); }
const out = 'public/media';
for (const d of ['env', 'chars/lumi', 'chars/pip', 'ui']) fs.mkdirSync(path.join(out, d), { recursive: true });
const grade = (img) => img.modulate({ saturation: 1.05 }).linear(1.04, -4);

const env = {
  l05: ['cinematic', 'detail_walls', 'detail_exit'],
  l10: ['cinematic', 'detail_exit', 'detail_levers'],
  l15: ['cinematic', 'detail_bridges', 'detail_exit'],
  l20: ['cinematic', 'detail_hall', 'detail_ambience'],
  l25: ['cinematic', 'detail_heart', 'detail_court'],
};
for (const [lv, shots] of Object.entries(env)) {
  const L = lv.toUpperCase();
  await sharp(path.join(src, 'cap', `${L}_diorama.png`)).trim({ threshold: 0 }).resize({ width: 2400, withoutEnlargement: true })
    .webp({ quality: 80, alphaQuality: 90 }).toFile(path.join(out, 'env', `${lv}-diorama.webp`));
  for (const [i, s] of shots.entries()) {
    const name = i === 0 ? 'cinematic' : `detail-${i}`;
    await grade(sharp(path.join(src, 'cap', `${L}_${s}.png`))).resize({ width: i === 0 ? 2560 : 1600 })
      .webp({ quality: 78 }).toFile(path.join(out, 'env', `${lv}-${name}.webp`));
  }
}
// character turnarounds: one shared crop box per character so the sequence does not jitter
async function seq(who, h) {
  const dir = path.join(src, 'chars', `${who}_rgba`);
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.png')).sort();
  let box = null;
  for (const f of files) {
    const { data, info } = await sharp(path.join(dir, f)).raw().toBuffer({ resolveWithObject: true });
    let x0 = info.width, y0 = info.height, x1 = 0, y1 = 0;
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
      if (data[(y * info.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    box = box ? { x0: Math.min(box.x0, x0), y0: Math.min(box.y0, y0), x1: Math.max(box.x1, x1), y1: Math.max(box.y1, y1) } : { x0, y0, x1, y1 };
  }
  const pad = 12;
  const left = Math.max(0, box.x0 - pad), top = Math.max(0, box.y0 - pad);
  const width = box.x1 - left + pad, height = box.y1 - top + pad;
  for (const [i, f] of files.entries()) {
    await sharp(path.join(dir, f)).extract({ left, top, width, height }).resize({ height: h })
      .webp({ quality: 72, alphaQuality: 80 }).toFile(path.join(out, 'chars', who, `${String(i).padStart(2, '0')}.webp`));
  }
  console.log(who, files.length, 'frames', width, 'x', height);
}
await seq('lumi', 820);
await seq('pip', 460);

const ui = ['home', 'home_w2', 'home_w3', 'home_w4', 'home_w5', 'worlds', 'levels', 'settings', 'customize_trails', 'hud_local', 'hud_full', 'pause', 'capture'];
for (const u of ui) await sharp(path.join(src, 'ui', `${u}.png`)).resize({ width: 1600 }).webp({ quality: 82 }).toFile(path.join(out, 'ui', `${u.replace('_', '-')}.webp`));
console.log('done');
