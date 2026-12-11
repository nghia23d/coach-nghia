import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE } from './src/config.mjs';

// SITE_URL / BASE_PATH do GitHub Actions truyền vào khi deploy lên GitHub Pages (web nằm trong thư mục con).
// Khi dùng tên miền riêng hoặc Cloudflare Pages thì không cần đặt, web chạy ở gốc "/".
const base = process.env.BASE_PATH || '/';

/** Gắn base vào các đường dẫn tuyệt đối viết tay trong HTML (href="/...", src="/...") khi web chạy trong thư mục con. */
const prefixBase = {
  name: 'prefix-base',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const b = base.replace(/\/$/, '');
      if (!b) return;
      const root = fileURLToPath(dir);
      const files = (await readdir(root, { recursive: true })).filter((f) => f.endsWith('.html')).map((f) => join(root, f));
      for (const f of files) {
        const html = await readFile(f, 'utf8');
        const out = html.replace(/\b(href|src|action|poster)="\/(?!\/)/g, (m, attr, i) => (html.startsWith(b + '/', i + attr.length + 2) ? m : `${attr}="${b}/`));
        if (out !== html) await writeFile(f, out);
      }
    },
  },
};

export default defineConfig({
  site: process.env.SITE_URL || SITE.url,
  base,
  integrations: [sitemap({ filter: (page) => !page.includes('/404') }), prefixBase],
});
