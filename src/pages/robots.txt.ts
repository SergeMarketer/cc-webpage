import type { APIRoute } from 'astro';
import { loadSiteRuntime } from '../config/resolve';

export const GET: APIRoute = () => {
  const { indexable, links } = loadSiteRuntime();
  const lines = ['User-agent: *', 'Allow: /'];
  // Only a validated launch build advertises a sitemap. Preview output is kept out of the index by a noindex meta tag.
  if (indexable && links.siteUrl) lines.push('', `Sitemap: ${links.siteUrl}/sitemap-index.xml`);
  return new Response(`${lines.join('\n')}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
