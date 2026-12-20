// Re-submit GPT Image tasks B and C cleanly via cmd redirection, then parse b64 out of all three.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const jobs = [
  { data: 'brand/gpt3-b.json', out: 'brand/gpt3-b.png' },
  { data: 'brand/gpt3-c.json', out: 'brand/gpt3-c.png' },
];

for (const j of jobs) {
  const json = j.out.replace(/\.png$/, '.json');
  const err = j.out.replace(/\.png$/, '.err');
  const res = spawnSync(
    'cmd',
    ['/c', `treg call piapi.image-gen.gpt-image-2 --method POST --data @${j.data} --await --timeout 900 > ${json} 2> ${err}`],
    { encoding: 'utf8', maxBuffer: 128 * 1024 * 1024, timeout: 950000, windowsHide: true }
  );
  console.log(j.data, 'exit', res.status);
  const text = readFileSync(json, 'utf8');
  const m = text.match(/"b64_json"\s*:\s*"([A-Za-z0-9+/=]+)"/);
  if (!m) {
    console.log('  no b64 in', json, '; head:', text.slice(0, 300).replace(/\s+/g, ' '));
    console.log('  stderr tail:', readFileSync(err, 'utf8').slice(-400).replace(/\s+/g, ' '));
    continue;
  }
  writeFileSync(j.out, Buffer.from(m[1], 'base64'));
  console.log('  ->', j.out, Math.round((m[1].length * 3) / 4 / 1024) + ' KB');
}

// Validate all three PNGs
for (const name of ['gpt3-a.png', 'gpt3-b.png', 'gpt3-c.png']) {
  try {
    const meta = await sharp(`brand/${name}`).metadata();
    console.log(name, 'valid', meta.width + 'x' + meta.height, meta.format);
  } catch (e) {
    console.log(name, 'INVALID:', String(e).slice(0, 120));
  }
}
