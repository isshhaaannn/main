// Takes the still picture of each live model that shows while it loads: public/3d -> public/plates.
// The stills come from the site's own renderer, so the live model fades in exactly on top of them.
//
//   node 3d/posters.mjs [name,name]      (dev server running; BASE defaults to localhost:3100)
//
// It needs a bare page that shows one model. Not shipped; create it at app/dev-specimen/page.jsx:
//   <div style={{ position: 'fixed', inset: 0, zIndex: 9999 }}>
//     <Specimen still poster={false} name={q.name} variant={q.variant || 'day'} /></div>
import { chromium } from 'playwright';
import sharp from 'sharp';
import fs from 'node:fs';

const BASE = process.env.BASE || 'http://localhost:3100';
const all = fs.readdirSync('public/3d').filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4));
const jobs = (process.argv[2]?.split(',') || all).map((n) => [n, 'day']);
if (!process.argv[2]) jobs.push(['monstera', 'night']);

const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--window-position=-2400,0'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 507 }, deviceScaleFactor: 2 });
for (const [name, variant] of jobs) {
  await page.goto(`${BASE}/dev-specimen?still=1&name=${name}&variant=${variant}`);
  await page.waitForSelector('.specimen.is-ready', { timeout: 60000 });
  await page.addStyleTag({ content: 'html,body,:has(.specimen){background:none!important} :not(.specimen *)::before,:not(.specimen *)::after,nextjs-portal,.specimen__hint{display:none!important} body *{visibility:hidden} .specimen,.specimen *{visibility:visible!important}' });
  await page.waitForTimeout(1500);
  const shot = await page.screenshot({ omitBackground: true });
  const file = `public/plates/${name}${variant === 'night' ? '-night' : ''}.webp`;
  await sharp(shot).resize({ height: 860 }).webp({ quality: 82, alphaQuality: 90 }).toFile(file);
  fs.writeFileSync(`${file}.json`, `${JSON.stringify({ prompt: `Origin: still of the live three.js model '${name}', which is built in Blender by 3d/build_specimens.py in this repo; no AI image generation. Rebuild: node 3d/posters.mjs ${name}`, createdAt: new Date().toISOString() }, null, 2)}\n`);
  console.log(file, Math.round(fs.statSync(file).size / 1024), 'KB');
}
await browser.close();
