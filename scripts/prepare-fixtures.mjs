// Builds isolated public/ directories for fixture builds so a real public/media/serge.mp4
// can never change fixture results, and fixture media can never reach a launch build.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const out = path.join(root, '.fixtures');
fs.rmSync(out, { recursive: true, force: true });

for (const kind of ['none', 'ready']) {
  const dir = path.join(out, `public-${kind}`);
  fs.mkdirSync(dir, { recursive: true });
  for (const entry of fs.readdirSync(path.join(root, 'public'), { withFileTypes: true })) {
    if (entry.name === 'media') continue;
    fs.cpSync(path.join(root, 'public', entry.name), path.join(dir, entry.name), { recursive: true });
  }
  if (kind === 'ready') {
    fs.cpSync(path.join(root, 'tests/fixtures/media'), path.join(dir, 'media'), { recursive: true });
  }
}
console.log('Fixture public dirs ready in .fixtures/');
