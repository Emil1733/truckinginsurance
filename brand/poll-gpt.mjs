// Poll the PiAPI GPT Image tasks (already submitted) and save the b64 images as PNG.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const tasks = [
  { id: 'cac14daf-9a08-4bd4-bd63-0bf2faffdf7d', out: 'brand/gpt3-a.png' },
  { id: '3550946e-09fb-4f4f-814f-e33f3bdf3df4', out: 'brand/gpt3-b.png' },
  { id: 'bdbf0dbe-7d01-4fa7-a907-b1830bd476f6', out: 'brand/gpt3-c.png' },
];

for (const t of tasks) {
  let done = false;
  for (let attempt = 0; attempt < 30 && !done; attempt++) {
    const raw = execFileSync('treg', ['call', 'piapi.task.get', '-p', `task_id=${t.id}`], {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      windowsHide: true,
    });
    const m = raw.match(/"b64_json"\s*:\s*"([A-Za-z0-9+/=]+)"/);
    if (m) {
      writeFileSync(t.out, Buffer.from(m[1], 'base64'));
      console.log(t.id, '->', t.out, Math.round((m[1].length * 3) / 4 / 1024) + ' KB');
      done = true;
    } else {
      const status = raw.match(/"status"\s*:\s*"([^"]+)"/)?.[1] ?? '?';
      console.log(t.id, 'attempt', attempt, 'status:', status);
      if (status !== 'pending' && status !== 'processing' && status !== 'Pending' && status !== 'Processing') {
        console.log('  raw head:', raw.slice(0, 300).replace(/\s+/g, ' '));
        break;
      }
      await new Promise((r) => setTimeout(r, 10000));
    }
  }
}
