import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import { loadSiteRuntime } from './src/config/resolve.ts';

// Fails the build early, naming each unresolved or invalid field, when mode is launch.
const runtime = loadSiteRuntime();

export default defineConfig({
  output: 'static',
  site: runtime.links.siteUrl,
  publicDir: runtime.publicDir,
  trailingSlash: 'ignore',
  integrations: runtime.links.siteUrl ? [sitemap()] : [],
  devToolbar: { enabled: false },
  build: { inlineStylesheets: 'auto' },
});
