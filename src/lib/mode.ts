export type SiteMode = 'launch' | 'fixture' | 'local';

export function resolveSiteMode(env: Record<string, string | undefined>): SiteMode {
  const explicit = env.SITE_MODE;
  if (explicit !== undefined && explicit !== '') {
    if (explicit !== 'launch' && explicit !== 'fixture' && explicit !== 'local') {
      throw new Error(`Unknown SITE_MODE "${explicit}". Use launch, fixture or local.`);
    }
    if (explicit === 'fixture' && env.VERCEL_ENV === 'production') {
      throw new Error('SITE_MODE=fixture is not allowed in a Vercel production build.');
    }
    return explicit;
  }
  if (env.VERCEL_ENV === 'production') return 'launch';
  return 'local';
}

/** Only a validated launch build may be indexed. Preview, fixture and local output carries noindex. */
export const isIndexable = (mode: SiteMode): boolean => mode === 'launch';
