import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';

// Exclude draft/scheduled blog slugs from sitemap so Google Search Console
// never reports "Submitted URL marked noindex"
const draftBlogPaths = new Set();
const blogsDir = path.resolve('./src/content/blogs');
if (fs.existsSync(blogsDir)) {
  for (const file of fs.readdirSync(blogsDir)) {
    if (!file.endsWith('.md')) continue;
    const raw = fs.readFileSync(path.join(blogsDir, file), 'utf-8');
    if (/^draft:\s*true\b/m.test(raw)) {
      draftBlogPaths.add(`/blog/${file.replace(/\.md$/, '')}/`);
    }
  }
}

export default defineConfig({
  site: 'https://rdsgrouporg.com',
  output: 'static',
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
  integrations: [
    sitemap({
      filter: (page) => {
        if (page.includes('/admin') || page.includes('/api/') || page.includes('/404')) {
          return false;
        }
        const pathname = new URL(page).pathname;
        return !draftBlogPaths.has(pathname);
      },
      changefreq: 'weekly',
      priority: 0.7,
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
