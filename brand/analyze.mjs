// Analyze the generated logo candidates: size, corner/background color, brand-color presence.
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const colors = {
  orange: '#ff5c00',
  charcoal: '#1a1d23',
  silver: '#e2e8f0',
};

function hexOf({ r, g, b }) {
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}

function near(c1, c2, tol = 40) {
  return Math.abs(c1.r - c2.r) < tol && Math.abs(c1.g - c2.g) < tol && Math.abs(c1.b - c2.b) < tol;
}

for (const name of ['gen-v1.jpg', 'gen-v2.jpg', 'gen-v3.jpg']) {
  const file = `brand/${name}`;
  const img = sharp(readFileSync(file));
  const meta = await img.metadata();
  const raw = await img.raw().toBuffer({ resolveWithObject: true });
  const { data, info } = raw;
  const W = info.width, H = info.height, ch = info.channels;
  const px = (x, y) => {
    const i = (y * W + x) * ch;
    return { r: data[i], g: data[i + 1], b: data[i + 2] };
  };
  const corners = [px(1, 1), px(W - 2, 1), px(1, H - 2), px(W - 2, H - 2)];
  // Sample a border ring to estimate the dominant background color
  let bg = { r: 0, g: 0, b: 0 };
  const ring = [];
  for (let x = 0; x < W; x += 8) ring.push(px(x, 1), px(x, H - 2));
  for (let y = 0; y < H; y += 8) ring.push(px(1, y), px(W - 2, y));
  bg = ring.reduce((a, c) => ({ r: a.r + c.r, g: a.g + c.g, b: a.b + c.b }), { r: 0, g: 0, b: 0 });
  bg = { r: Math.round(bg.r / ring.length), g: Math.round(bg.g / ring.length), b: Math.round(bg.b / ring.length) };
  // Brand color presence: count pixels near each brand color
  let orange = 0, charcoal = 0, silver = 0, total = 0;
  for (let i = 0; i < data.length; i += ch * 4) {
    total++;
    const c = { r: data[i], g: data[i + 1], b: data[i + 2] };
    if (near(c, { r: 255, g: 92, b: 0 }, 45)) orange++;
    else if (near(c, { r: 26, g: 29, b: 35 }, 25)) charcoal++;
    else if (near(c, { r: 226, g: 232, b: 240 }, 25)) silver++;
  }
  console.log(name, { w: W, h: H, channels: ch, format: meta.format });
  console.log('  corners:', corners.map(hexOf).join(' '));
  console.log('  avg border bg:', hexOf(bg));
  console.log('  brand pixels: orange', (100 * orange / total).toFixed(1) + '%', 'charcoal', (100 * charcoal / total).toFixed(1) + '%', 'silver', (100 * silver / total).toFixed(1) + '%');
}
