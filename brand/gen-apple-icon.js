const sharp = require('sharp');
sharp('brand/cand-h1.svg')
  .resize(180, 180)
  .png()
  .toFile('src/app/apple-icon.png')
  .then(() => console.log('apple-icon.png regenerated from M1'));
