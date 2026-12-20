// Submit B and C via PowerShell-free direct spawn, response to SEPARATE .resp files,
// then extract b64. Never overwrite the prompt files.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const jobs = [
  { data: 'brand/gpt3-b.json', out: 'brand/gpt3-b.png' },
  { data: 'brand/gpt3-c.json', out: 'brand/gpt3-c.png' },
];

for (const j of jobs) {
  const resp = j.out.replace(/\.png$/, '.resp');
  const res = spawnSync(
    'treg',
    ['call', 'piapi.image-gen.gpt-image-2', '--method', 'POST', '--data', `@${j.data}`, '--await', '--timeout', '900'],
    { cwd: process.cwd(), encoding: 'utf8', maxBuffer: 128 * 1024 * 1024, timeout: 950000, windowsHide: true }
  );
  const stdout = res.stdout || '';
  writeFileSync(resp, stdout);
  const m = stdout.match(/"b64_json"\s*:\s*"([A-Za-z0-9+/=]+)"/);
  if (!m) {
    console.log(j.data, 'exit', res.status, 'no b64; head:', stdout.slice(0, 400).replace(/\s+/g, ' '));
    continue;
  }
  writeFileSync(j.out, Buffer.from(m[1], 'base64'));
  console.log(j.data, '->', j.out, Math.round((m[1].length * 3) / 4 / 1024) + ' KB');
}

for (const name of ['gpt3-a.png', 'gpt3-b.png', 'gpt3-c.png']) {
  try {
    const meta = await sharp(`brand/${name}`).metadata();
    console.log(name, 'valid', meta.width + 'x' + meta.height, meta.format);
  } catch (e) {
    console.log(name, 'INVALID:', String(e).slice(0, 120));
  }
}
