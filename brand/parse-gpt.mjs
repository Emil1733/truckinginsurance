// Extract the b64 image from a treg --await output file and save it as PNG.
import { readFileSync, writeFileSync } from 'node:fs';

const jobs = [
  { in: 'brand/gpt3-a.out', out: 'brand/gpt3-a.png' },
  { in: 'brand/gpt3-b.out', out: 'brand/gpt3-b.png' },
  { in: 'brand/gpt3-c.out', out: 'brand/gpt3-c.png' },
];

for (const job of jobs) {
  const text = readFileSync(job.in, 'utf8');
  const key = '"b64_json":"';
  let idx = 0;
  let best = '';
  while ((idx = text.indexOf(key, idx)) !== -1) {
    idx += key.length;
    const end = text.indexOf('"', idx);
    if (end === -1) break;
    const cand = text.slice(idx, end);
    if (cand.length > best.length) best = cand;
    idx = end;
  }
  if (!best) {
    console.log(job.in, '-> NO b64_json found; first 300 chars:', text.slice(0, 300));
    continue;
  }
  writeFileSync(job.out, Buffer.from(best, 'base64'));
  console.log(job.in, '->', job.out, Math.round(best.length * 3 / 4 / 1024) + ' KB');
}
