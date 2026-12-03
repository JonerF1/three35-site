import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { siteUrl } from './src/site.config.ts';

export default defineConfig({
  site: siteUrl,
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [
    sitemap({
      // Leave out the 404 page and the no-JavaScript form confirmation.
      filter: (page) => !/\/(404|contact-sent)$/.test(page.replace(/\/$/, '')),
    }),
  ],
});
