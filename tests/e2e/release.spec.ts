import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const root = process.cwd();
const astro = path.join(root, 'node_modules', 'astro', 'bin', 'astro.mjs');

function build(env: Record<string, string>, outDir: string) {
  const clean = { ...process.env };
  for (const k of ['SITE_MODE', 'SITE_VALUES_FILE', 'VERCEL', 'VERCEL_ENV', 'FIXTURE_VIDEO']) delete clean[k];
  return spawnSync(process.execPath, [astro, 'build', '--outDir', outDir], {
    cwd: root, env: { ...clean, ...env }, encoding: 'utf8',
  });
}

test.describe('Q09 release guards', () => {
  test('a launch build with the tracked placeholders fails and names every unresolved field', () => {
    const r = build({ SITE_MODE: 'launch' }, 'dist-guard-test');
    expect(r.status).not.toBe(0);
    const out = r.stdout + r.stderr;
    for (const f of ['CONTACT_EMAIL', 'BOOKING_URL', 'LINKEDIN_URL', 'SITE_URL']) expect(out).toContain(f);
    expect(out).toContain('TO FILL BEFORE LAUNCH');
    expect(fs.existsSync(path.join(root, 'dist-guard-test'))).toBe(false);
  });

  test('a Vercel production build defaults to launch mode and fails on placeholders', () => {
    const r = build({ VERCEL_ENV: 'production' }, 'dist-guard-test');
    expect(r.status).not.toBe(0);
    expect(r.stdout + r.stderr).toContain('CONTACT_EMAIL');
  });

  test('fixture mode cannot run in a Vercel production build', () => {
    const r = build({ SITE_MODE: 'fixture', VERCEL_ENV: 'production' }, 'dist-guard-test');
    expect(r.status).not.toBe(0);
    expect(r.stdout + r.stderr).toMatch(/fixture is not allowed/i);
  });

  test('a values file cannot be used on Vercel', () => {
    const r = build({ SITE_MODE: 'launch', SITE_VALUES_FILE: 'tests/fixtures/launch-ready.json', VERCEL: '1' }, 'dist-guard-test');
    expect(r.status).not.toBe(0);
    expect(r.stdout + r.stderr).toMatch(/SITE_VALUES_FILE is not allowed on Vercel/);
  });

  test('invalid values still fail launch validation even from a values file', () => {
    const bad = path.join(root, 'tests/fixtures/.bad-values.json');
    fs.writeFileSync(bad, JSON.stringify({
      CONTACT_EMAIL: 'mailto:x@y.test', BOOKING_URL: 'http://insecure.test', LINKEDIN_URL: 'https://evil.test/in/x',
      SITE_URL: 'https://ok.test/path', VIDEO_PATH: '/media/serge.mp4',
    }));
    try {
      const r = build({ SITE_MODE: 'launch', SITE_VALUES_FILE: 'tests/fixtures/.bad-values.json' }, 'dist-guard-test');
      expect(r.status).not.toBe(0);
      const out = r.stdout + r.stderr;
      for (const f of ['CONTACT_EMAIL', 'BOOKING_URL', 'LINKEDIN_URL', 'SITE_URL']) expect(out).toContain(f);
    } finally {
      fs.rmSync(bad, { force: true });
    }
  });

  test('launch-mode output leaks no proof source, fixture data, placeholders or fixture media', () => {
    const dir = path.join(root, 'dist-launch-rehearsal');
    expect(fs.existsSync(dir), 'run npm run build:launch-rehearsal first').toBe(true);
    const files: string[] = [];
    const walk = (d: string) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : files.push(path.join(d, e.name))));
    walk(dir);
    const names = files.map((f) => path.relative(dir, f).replace(/\\/g, '/'));
    expect(names.filter((n) => /proof-points|\.fixtures|\.map$|\.md$|\.vtt$/.test(n))).toEqual([]);
    // The only mp4s in a launch build are the two page animations; the section video (fixture) must not be present.
    expect(names.filter((n) => /\.mp4$/.test(n) && !/where-the-work-gets-stuck|60000-videos-tagged/.test(n))).toEqual([]);
    expect(names.filter((n) => /^media\//.test(n))).toEqual([]);
    const textual = files.filter((f) => /\.(html|css|js|txt|xml|json|svg)$/.test(f));
    const banned = [
      'TO FILL BEFORE LAUNCH', 'fixture', 'proof-points', 'Proof Points', '$12k', '$2,500/month', '26%', '38%',
      'upw-proposal', 'Hady', 'Snaply', 'ActiveCampaign', 'Funnelytics',
    ];
    for (const f of textual) {
      const t = fs.readFileSync(f, 'utf8');
      for (const b of banned) expect(t.includes(b), `${path.relative(dir, f)} contains "${b}"`).toBe(false);
    }
    expect(execFileSync(process.execPath, ['-e', 'process.stdout.write("ok")'], { encoding: 'utf8' })).toBe('ok');
  });

  test('fixture builds are noindex and never contain placeholders', () => {
    for (const d of ['dist-fixture', 'dist-fixture-video']) {
      const html = fs.readFileSync(path.join(root, d, 'index.html'), 'utf8');
      expect(html).toMatch(/<meta name="robots" content="noindex/);
      expect(html).not.toContain('TO FILL BEFORE LAUNCH');
    }
    const launchHtml = fs.readFileSync(path.join(root, 'dist-launch-rehearsal', 'index.html'), 'utf8');
    expect(launchHtml).not.toMatch(/name="robots"/);
  });
});
