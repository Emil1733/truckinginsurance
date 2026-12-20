// Sanity-check the cutout candidates: corners transparent, no big leftover background,
// brand colors present.
import sharp from 'sharp';

for (const name of ['cand3-a.png', 'cand3-b.png', 'cand3-c.png']) {
  const img = sharp(`brand/${name}`);
  const meta = await img.metadata();
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const at = (x, y) => {
    const i = (y * W + x) * 4;
    return { r: data[i], g: data[i + 1], b: data[i + 2], a: data[i + 3] };
  };
  let opaque = 0, lightOpaque = 0, orange = 0, charcoal = 0, silver = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const c = at(x, y);
      if (c.a > 40) {
        opaque++;
        if (c.r > 200 && c.g > 200 && c.b > 200) lightOpaque++;
        if (c.r > 200 && c.g > 40 && c.g < 130 && c.b < 60) orange++;
        if (c.r < 60 && c.g < 60 && c.b < 70) charcoal++;
        if (c.r > 190 && c.g > 190 && c.b > 190 && c.r < 245) silver++;
      }
    }
  }
  const pct = (n) => ((100 * n) / (W * H)).toFixed(1) + '%';
  const corners = [at(0, 0), at(W - 1, 0), at(0, H - 1), at(W - 1, H - 1)];
  console.log(name, W + 'x' + H, 'opaque', pct(opaque), 'leftoverLight', pct(lightOpaque), 'orange', pct(orange), 'charcoal', pct(charcoal), 'silver', pct(silver));
  console.log('  corner alpha:', corners.map((c) => c.a).join(','));
}
