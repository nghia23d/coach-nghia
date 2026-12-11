import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE } from './src/config.mjs';

// SITE_URL / BASE_PATH do GitHub Actions truyền vào khi deploy lên GitHub Pages (web nằm trong thư mục con).
// Khi dùng tên miền riêng hoặc Cloudflare Pages thì không cần đặt, web chạy ở gốc "/".
const base = process.env.BASE_PATH || '/';
// Mã phiên bản mỗi lần build: gắn ?v= vào ảnh trong /assets/ và ghi dist/version.json,
// để trình duyệt lấy bản mới ngay sau khi deploy (scripts/version.js tự tải lại trang khi có bản mới).
const BUILD = String(Date.now());
process.env.PUBLIC_BUILD = BUILD;

/** Gắn base vào các đường dẫn tuyệt đối viết tay trong HTML (href="/...", src="/...") khi web chạy trong thư mục con. */
const prefixBase = {
  name: 'prefix-base',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const b = base.replace(/\/$/, '');
      const root = fileURLToPath(dir);
      await writeFile(join(root, 'version.json'), JSON.stringify({ v: BUILD }));
      // Ảnh gọi trong CSS (url(...)) cũng gắn ?v= để đổi ảnh là trình duyệt tải lại
      for (const f of (await readdir(join(root, '_astro'))).filter((f) => f.endsWith('.css')).map((f) => join(root, '_astro', f))) {
        const css = await readFile(f, 'utf8');
        await writeFile(f, css.replace(/url\(([^)"']*\/assets\/[^)"'?]+\.(?:webp|jpg|png|svg))\)/g, `url($1?v=${BUILD})`));
      }
      const files = (await readdir(root, { recursive: true })).filter((f) => f.endsWith('.html')).map((f) => join(root, f));
      for (const f of files) {
        const html = (await readFile(f, 'utf8')).replace(/((?:src|href|poster|content)="[^"]*\/assets\/[^"?]+\.(?:webp|jpg|png|svg))"/g, `$1?v=${BUILD}"`);
        if (!b) { await writeFile(f, html); continue; }
        const out = html.replace(/\b(href|src|action|poster)="\/(?!\/)/g, (m, attr, i) => (html.startsWith(b + '/', i + attr.length + 2) ? m : `${attr}="${b}/`));
        await writeFile(f, out);
      }
    },
  },
};

export default defineConfig({
  site: process.env.SITE_URL || SITE.url,
  base,
  integrations: [sitemap({ filter: (page) => !page.includes('/404') && !page.includes('/admin') }), prefixBase],
});
