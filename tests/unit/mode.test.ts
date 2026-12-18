import { describe, expect, it } from 'vitest';
import { isIndexable, resolveSiteMode } from '../../src/lib/mode';

describe('resolveSiteMode', () => {
  it('honors explicit SITE_MODE', () => {
    expect(resolveSiteMode({ SITE_MODE: 'launch' })).toBe('launch');
    expect(resolveSiteMode({ SITE_MODE: 'fixture' })).toBe('fixture');
    expect(resolveSiteMode({ SITE_MODE: 'local' })).toBe('local');
  });
  it('Vercel production defaults to launch, preview to local', () => {
    expect(resolveSiteMode({ VERCEL_ENV: 'production' })).toBe('launch');
    expect(resolveSiteMode({ VERCEL_ENV: 'preview' })).toBe('local');
  });
  it('defaults to local', () => expect(resolveSiteMode({})).toBe('local'));
  it('a fixture request can never run on Vercel production', () => {
    expect(() => resolveSiteMode({ SITE_MODE: 'fixture', VERCEL_ENV: 'production' })).toThrow();
  });
  it('rejects unknown modes', () => expect(() => resolveSiteMode({ SITE_MODE: 'prod' })).toThrow());
  it('only launch is indexable', () => {
    expect(isIndexable('launch')).toBe(true);
    expect(isIndexable('fixture')).toBe(false);
    expect(isIndexable('local')).toBe(false);
  });
});
