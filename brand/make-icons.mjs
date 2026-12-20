// One-off: render the master badge SVG into the PNG sizes the site uses.
// Run: node brand/make-icons.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const svg = readFileSync(new URL('./tce-badge-shield.svg', import.meta.url));

// Apple touch icon: 180x180 with a transparent margin so iOS never clips the badge.
const apple = await sharp(svg, { density: 300 })
  .resize(144, 144)
  .extend({ top: 18, bottom: 18, left: 18, right: 18, background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toFile(fileURLToPath(new URL('../src/app/apple-icon.png', import.meta.url)));

console.log('apple-icon.png ->', apple.width + 'x' + apple.height);
