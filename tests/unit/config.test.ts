import { describe, expect, it } from 'vitest';
import {
  PLACEHOLDER,
  validateBookingUrl,
  validateConfig,
  validateEmail,
  validateLinkedinUrl,
  validateSiteUrl,
  validateVideoPath,
  type ConfigInput,
} from '../../src/lib/config';

const good: ConfigInput = {
  CONTACT_EMAIL: 'hello@prod-like.test',
  BOOKING_URL: 'https://cal.prod-like.test/consult?src=site#pick',
  LINKEDIN_URL: 'https://www.linkedin.com/in/some-person/',
  SITE_URL: 'https://www.prod-like.test',
  VIDEO_PATH: '/media/serge.mp4',
};

describe('validateEmail', () => {
  it('accepts one plain address', () => expect(validateEmail('a.b+c@example.com')).toBeNull());
  it.each([
    ['empty', ''],
    ['whitespace inside', 'a b@example.com'],
    ['leading space', ' a@example.com'],
    ['newline header injection', 'a@example.com\nBcc: x@y.com'],
    ['encoded newline', 'a@example.com%0aBcc:x@y.com'],
    ['existing scheme', 'mailto:a@example.com'],
    ['query string', 'a@example.com?subject=hi'],
    ['two addresses (comma)', 'a@example.com,b@example.com'],
    ['two addresses (semicolon)', 'a@example.com;b@example.com'],
    ['no domain dot', 'a@localhost'],
    ['no at sign', 'example.com'],
    ['angle brackets', '<a@example.com>'],
  ])('rejects %s', (_n, v) => expect(validateEmail(v)).not.toBeNull());
});

describe('validateBookingUrl', () => {
  it('accepts https with query and fragment', () => expect(validateBookingUrl(good.BOOKING_URL)).toBeNull());
  it.each([
    ['http', 'http://cal.example.com/x'],
    ['relative', '/book'],
    ['credentials', 'https://user:pw@cal.example.com/x'],
    ['javascript scheme', 'javascript:alert(1)'],
    ['whitespace', 'https://cal.example.com/a b'],
    ['empty', ''],
  ])('rejects %s', (_n, v) => expect(validateBookingUrl(v)).not.toBeNull());
});

describe('validateLinkedinUrl', () => {
  it.each(['https://linkedin.com/in/serge', 'https://www.linkedin.com/in/serge-x/'])('accepts %s', (v) =>
    expect(validateLinkedinUrl(v)).toBeNull(),
  );
  it.each([
    ['other host', 'https://notlinkedin.com/in/serge'],
    ['lookalike host', 'https://linkedin.com.evil.test/in/serge'],
    ['subdomain', 'https://evil.linkedin.com/in/serge'],
    ['http', 'http://www.linkedin.com/in/serge'],
    ['company page', 'https://www.linkedin.com/company/acme'],
    ['no profile path', 'https://www.linkedin.com/'],
    ['credentials', 'https://u:p@www.linkedin.com/in/serge'],
  ])('rejects %s', (_n, v) => expect(validateLinkedinUrl(v)).not.toBeNull());
});

describe('validateSiteUrl', () => {
  it.each(['https://example.com', 'https://example.com/', 'https://www.example.com'])('accepts %s', (v) =>
    expect(validateSiteUrl(v)).toBeNull(),
  );
  it.each([
    ['http', 'http://example.com'],
    ['path', 'https://example.com/home'],
    ['query', 'https://example.com/?a=1'],
    ['fragment', 'https://example.com/#x'],
    ['credentials', 'https://u@example.com'],
    ['placeholder', PLACEHOLDER],
  ])('rejects %s', (_n, v) => expect(validateSiteUrl(v)).not.toBeNull());
});

describe('validateVideoPath', () => {
  it.each(['/media/serge.mp4', '/media/sub/clip-1.mp4'])('accepts %s', (v) => expect(validateVideoPath(v)).toBeNull());
  it.each([
    ['remote', 'https://cdn.example.com/serge.mp4'],
    ['protocol-relative', '//cdn.example.com/serge.mp4'],
    ['traversal', '/media/../secret.mp4'],
    ['encoded traversal', '/media/%2e%2e/secret.mp4'],
    ['backslash', '/media\\..\\x.mp4'],
    ['query', '/media/serge.mp4?x=1'],
    ['fragment', '/media/serge.mp4#t=1'],
    ['outside media', '/other/serge.mp4'],
    ['not mp4', '/media/serge.webm'],
    ['no leading slash', 'media/serge.mp4'],
    ['null byte', '/media/serge.mp4\u0000'],
  ])('rejects %s', (_n, v) => expect(validateVideoPath(v)).not.toBeNull());
});

describe('validateConfig', () => {
  it('passes a production-ready config in launch mode', () => {
    expect(validateConfig(good, 'launch')).toEqual({ ok: true, issues: [] });
  });
  it('launch mode rejects placeholders and names every field', () => {
    const r = validateConfig(
      { ...good, CONTACT_EMAIL: PLACEHOLDER, BOOKING_URL: PLACEHOLDER, LINKEDIN_URL: PLACEHOLDER, SITE_URL: PLACEHOLDER },
      'launch',
    );
    expect(r.ok).toBe(false);
    expect(r.issues.map((i) => i.field).sort()).toEqual(['BOOKING_URL', 'CONTACT_EMAIL', 'LINKEDIN_URL', 'SITE_URL']);
    expect(r.issues.every((i) => i.reason === 'unresolved')).toBe(true);
  });
  it('launch mode reports invalid (not unresolved) values', () => {
    const r = validateConfig({ ...good, BOOKING_URL: 'http://x.test' }, 'launch');
    expect(r.issues).toEqual([expect.objectContaining({ field: 'BOOKING_URL', reason: 'invalid' })]);
  });
  it('lenient mode allows placeholders', () => {
    const r = validateConfig({ ...good, CONTACT_EMAIL: PLACEHOLDER, SITE_URL: PLACEHOLDER }, 'lenient');
    expect(r.ok).toBe(true);
  });
  it('lenient mode still rejects malformed non-placeholder values', () => {
    const r = validateConfig({ ...good, CONTACT_EMAIL: 'mailto:a@b.co' }, 'lenient');
    expect(r.ok).toBe(false);
  });
  it('rejects a bad video path in every mode', () => {
    for (const m of ['launch', 'lenient'] as const) {
      expect(validateConfig({ ...good, VIDEO_PATH: '/media/../x.mp4' }, m).ok).toBe(false);
    }
  });
});
