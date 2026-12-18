import { describe, expect, it } from 'vitest';
import { PLACEHOLDER } from '../../src/lib/config';
import { absoluteUrl, canonicalUrl, mailtoHref, resolveLinks } from '../../src/lib/hrefs';

describe('hrefs', () => {
  it('builds a bare mailto with no subject or query', () => {
    expect(mailtoHref('x@y.test')).toBe('mailto:x@y.test');
  });
  it('canonical URL has trailing slash and no extras', () => {
    expect(canonicalUrl('https://example.test')).toBe('https://example.test/');
    expect(canonicalUrl('https://example.test/')).toBe('https://example.test/');
  });
  it('builds absolute asset URLs from the origin', () => {
    expect(absoluteUrl('https://example.test/', '/og.jpg')).toBe('https://example.test/og.jpg');
  });
  it('preserves booking query and fragment byte for byte', () => {
    const b = 'https://cal.test/serge/intro?utm_x=1&name=A%20B#slot';
    const r = resolveLinks({
      CONTACT_EMAIL: 'x@y.test',
      BOOKING_URL: b,
      LINKEDIN_URL: 'https://www.linkedin.com/in/q',
      SITE_URL: 'https://example.test',
      VIDEO_PATH: '/media/serge.mp4',
    });
    expect(r.bookingUrl).toBe(b);
    expect(r.mailto).toBe('mailto:x@y.test');
    expect(r.canonical).toBe('https://example.test/');
  });
  it('treats placeholders as unavailable (no dummy hrefs)', () => {
    const r = resolveLinks({
      CONTACT_EMAIL: PLACEHOLDER,
      BOOKING_URL: PLACEHOLDER,
      LINKEDIN_URL: PLACEHOLDER,
      SITE_URL: PLACEHOLDER,
      VIDEO_PATH: '/media/serge.mp4',
    });
    expect(r).toEqual({});
  });
});
