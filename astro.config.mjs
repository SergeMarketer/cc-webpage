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
  vite: {
    build: {
      // The page ships no external scripts (tests/e2e/sections.spec.ts forbids script[src]). Astro only inlines
      // script chunks under the asset limit, and the shader script is bigger than the 4 KB default, so always inline
      // those. Returning undefined keeps the default behaviour for images, fonts and everything else.
      assetsInlineLimit: (file) => (file.includes('astro_type_script') ? true : undefined),
    },
  },
});
