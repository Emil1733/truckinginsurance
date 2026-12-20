// Remove the light background from the generated candidates and save transparent PNGs.
// Flood fill from the borders only, so silver details inside the badge survive,
// then eat the light anti-aliasing halo at the badge edge, trim and resize.
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const JOBS = [
  { in: 'brand/gpt3-a.png', out: 'brand/cand3-a.png', maxW: 640 },
  { in: 'brand/gpt3-b.png', out: 'brand/cand3-b.png', maxW: 640 },
  { in: 'brand/gpt3-c.png', out: 'brand/cand3-c.png', maxW: 900 },
];

async function loadRaw(file) {
  const { data, info } = await sharp(readFileSync(file)).raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height, ch: info.channels };
}

function dist(a, b) {
  return Math.sqrt((a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2);
}

for (const job of JOBS) {
  const { data, w, h, ch } = await loadRaw(job.in);
  const at = (x, y) => {
    const i = (y * w + x) * ch;
    return { r: data[i], g: data[i + 1], b: data[i + 2] };
  };

  // 1. Average border color as the background seed
  let br = 0, bg = 0, bb = 0, n = 0;
  for (let x = 0; x < w; x += 4) {
    for (const y of [0, 1, h - 1, h - 2]) {
      const c = at(x, y); br += c.r; bg += c.g; bb += c.b; n++;
    }
  }
  for (let y = 0; y < h; y += 4) {
    for (const x of [0, 1, w - 1, w - 2]) {
      const c = at(x, y); br += c.r; bg += c.g; bb += c.b; n++;
    }
  }
  const seed = { r: br / n, g: bg / n, b: bb / n };

  // 2. Flood fill from all border pixels; keep = not background
  const keep = new Uint8Array(w * h); // 1 = background
  const q = [];
  const push = (x, y) => { if (x >= 0 && y >= 0 && x < w && y < h && !keep[y * w + x]) { keep[y * w + x] = 1; q.push(x, y); } };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  let head = 0;
  while (head < q.length) {
    const x = q[head++], y = q[head++];
    const nb = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
    for (const [nx, ny] of nb) {
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || keep[ny * w + nx]) continue;
      if (dist(at(nx, ny), seed) < 60) push(nx, ny);
    }
  }

  // 3. Eat the halo: light pixels adjacent to background become background (2 passes)
  const lightNearSeed = (c) => dist(c, seed) < 60;
  for (let pass = 0; pass < 2; pass++) {
    const toClear = [];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (keep[i]) continue;
        if (!lightNearSeed(at(x, y))) continue;
        if (keep[i - 1] || keep[i + 1] || keep[i - w] || keep[i + w]) toClear.push(i);
      }
    }
    for (const i of toClear) keep[i] = 1;
  }

  // 4. Build RGBA buffer
  const rgba = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const s = i * ch, d = i * 4;
    rgba[d] = data[s]; rgba[d + 1] = data[s + 1]; rgba[d + 2] = data[s + 2];
    rgba[d + 3] = keep[i] ? 0 : 255;
  }
  const kept = Math.round((1 - keep.reduce((a, b) => a + b, 0) / keep.length) * 1000) / 10;

  await sharp(rgba, { raw: { width: w, height: h, channels: 4 } })
    .trim({ threshold: 2 })
    .resize({ width: job.maxW, withoutEnlargement: true })
    .png()
    .toFile(job.out);
  console.log(job.in, '->', job.out, 'kept', kept + '% of pixels');
}
