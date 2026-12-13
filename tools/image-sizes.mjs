// Makes smaller copies of the large pictures in public/, so phones and small
// cards do not download full-width files. Run after adding or changing pictures:
//   node tools/image-sizes.mjs
// Output: public/_sizes/** and lib/imageSizes.json (both belong in git).
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const WIDTHS = [480, 960];
const MIN_BYTES = 40 * 1024;
const OUT = "public/_sizes";

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.posix.join(dir, e.name);
    if (p === OUT) return [];
    return e.isDirectory() ? walk(p) : [p];
  });

fs.rmSync(OUT, { recursive: true, force: true });
const manifest = {};
let count = 0;
for (const file of walk("public").filter((f) => /\.(webp|png|jpe?g)$/i.test(f)).sort()) {
  const bytes = fs.statSync(file).size;
  if (bytes < MIN_BYTES) continue;
  const input = fs.readFileSync(file);
  const { width } = await sharp(input).metadata();
  const src = file.slice("public".length);
  for (const w of WIDTHS) {
    if (width <= w) continue;
    const data = await sharp(input).resize({ width: w }).webp({ quality: 72 }).toBuffer();
    if (data.length > bytes * 0.8) continue;
    const out = `${OUT}${src.replace(/\.\w+$/, "")}-${w}.webp`;
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, data);
    (manifest[src] ||= []).push(w);
    count++;
  }
}
fs.writeFileSync("lib/imageSizes.json", JSON.stringify(manifest, null, 1) + "\n");
console.log(`${count} copies of ${Object.keys(manifest).length} pictures`);
