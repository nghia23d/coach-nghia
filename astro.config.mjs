import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE } from './src/config.mjs';
import { logoSvg, faviconSvg } from './src/data/logo.mjs';
// favicon.svg sinh từ logo.mjs + màu trong tokens.css: đổi logo hay tông màu thì favicon đổi theo
const tokens = Object.fromEntries([...(await readFile('src/styles/tokens.css', 'utf8')).matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
await writeFile('public/assets/favicon.svg', faviconSvg(tokens));
// Khung ảnh trong bài blog: ảnh đứng riêng một đoạn (![mô tả](đường dẫn)) → <figure class="khung"> có chân khung gồm logo + chữ "Ảnh minh họa"
// (chỉ với ảnh có mô tả bắt đầu bằng "Ảnh minh họa"; mô tả chi tiết vẫn nằm trong alt cho Google và trình đọc màn hình).
// Khung vẽ bằng CSS (blog.css .khung) theo màu web, logo lấy từ logo.mjs: đổi logo hay tông màu không cần tạo lại ảnh.
// Làm sau khi build (HTML tĩnh) vì bộ markdown mặc định của Astro 7 không nhận rehype plugin.
// Ảnh động tác (tools/anh/specs, type exercise): thay ảnh in sẵn chữ bằng hai ảnh sạch ở assets/dong-tac (tools/anh/dong-tac.py), tên bài và lưu ý là chữ thật, ghi rõ nguồn.
const SPEC = 'tools/anh/specs';
const dongTac = new Map((await Promise.all((await readdir(SPEC)).filter((f) => f.endsWith('.json')).map(async (f) => JSON.parse(await readFile(join(SPEC, f), 'utf8')).filter((x) => x.type === 'exercise').map((x) => [`/assets/blog/${f.slice(0, -5)}/${x.file}`, x])))).flat());
// Bài viết: khung "Tóm nhanh" lên đầu bài, trước đoạn mở (trong file .md nó nằm sau đoạn mở để đoạn đó làm trích dẫn cho Google)
const tomLenDau = (html) => html.replace(/(<div class="art-body prose">)([\s\S]*?)(<blockquote>\s*<p><strong>Tóm nhanh[\s\S]*?<\/blockquote>)/, '$1$3$2');
const khungAnh = (html) => tomLenDau(html).replace(/<p>\s*(<img\b[^>]*>)\s*<\/p>/g, (m, img) => {
  const dt = dongTac.get(img.match(/\bsrc="([^"?]+)/)?.[1]);
  if (dt) return `<figure class="khung dt"><div class="dt-2">${['Bắt đầu', 'Kết thúc'].map((t, i) => `<div><img src="/assets/dong-tac/${dt.id}-${i + 1}.webp" alt="${dt.label}: ${t.toLowerCase()}"><b>${t}</b></div>`).join('')}</div><figcaption><b>${dt.label}</b><ul>${(dt.cues || []).map((c) => `<li>${c}</li>`).join('')}</ul><small>Ảnh: free-exercise-db</small></figcaption></figure>`;
  if (!/\balt="Ảnh minh họa/.test(img)) return `<figure class="khung">${img}</figure>`; // bảng, biểu đồ, hình các bước: không cần chân khung
  return `<figure class="khung">${img}<figcaption aria-hidden="true">${logoSvg(20, 'khung-logo')}<span>Ảnh minh họa</span></figcaption></figure>`;
}).replace(/<table>[\s\S]*?<\/table>/g, (bang) => {
  // Bảng từ bốn cột: ghi tên cột vào từng ô để điện thoại xếp mỗi hàng thành một khối (blog.css .nhieu-cot)
  const cot = [...bang.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').replace(/"/g, '&quot;').trim());
  if (cot.length < 4) return bang;
  return bang.replace('<table>', '<table class="nhieu-cot">').replace(/<tr>([\s\S]*?)<\/tr>/g, (hang, trong) => { let i = 0; return `<tr>${trong.replace(/<td\b/g, () => `<td data-nhan="${cot[i++] || ''}"`)}</tr>`; });
}).replace(/<td( data-nhan="[^"]*")?>(\d[^<]{0,11})<\/td>/g, '<td$1 class="so">$2</td>'); // ô số ngắn ("3 x 8–10", "2 phút"): không gãy dòng
// lastmod cho sitemap: ngày cập nhật (updated) hoặc ngày đăng (date) trong frontmatter từng bài blog
const BLOG = 'src/content/blog';
const blogDates = Object.fromEntries(await Promise.all((await readdir(BLOG)).filter((f) => f.endsWith('.md')).map(async (f) => {
  const fm = (await readFile(join(BLOG, f), 'utf8')).split('---')[1] || '';
  const d = fm.match(/^updated:\s*["']?([\d-]+)/m)?.[1] || fm.match(/^date:\s*["']?([\d-]+)/m)?.[1];
  return [f.slice(0, -3), d];
})));
import { toiUuHtml, maPhienBan } from './tools/anh/toi-uu-build.mjs';

// SITE_URL / BASE_PATH do GitHub Actions truyền vào khi deploy lên GitHub Pages (web nằm trong thư mục con).
// Khi dùng tên miền riêng hoặc Cloudflare Pages thì không cần đặt, web chạy ở gốc "/".
const base = process.env.BASE_PATH || '/';
// Mã mỗi lần build ghi vào dist/version.json để scripts/version.js tự tải lại trang khi có bản mới.
// File trong /assets/ thì gắn ?v= theo nội dung từng file: chỉ file đổi mới phải tải lại.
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
      // Ảnh gọi trong CSS (url(...)) cũng gắn ?v= theo nội dung
      for (const f of (await readdir(join(root, '_astro'))).filter((f) => f.endsWith('.css')).map((f) => join(root, '_astro', f))) {
        const css = await readFile(f, 'utf8');
        await writeFile(f, await maPhienBan(root, css.replace(/url\(([^)"']*\/assets\/[^)"'?]+)\)/g, 'url("$1")')));
      }
      const files = (await readdir(root, { recursive: true })).filter((f) => f.endsWith('.html')).map((f) => join(root, f));
      for (const f of files) {
        // Ảnh: bản nhỏ + srcset + lazy + màu giữ chỗ; mọi file /assets/ khác gắn ?v= theo nội dung (tools/anh/toi-uu-build.mjs)
        const raw = await readFile(f, 'utf8');
        let html = await maPhienBan(root, await toiUuHtml(root, f.includes(`${join('blog', '')}`) ? khungAnh(raw) : raw));
        if (!b) { await writeFile(f, html); continue; }
        const out = html.replace(/\b(href|src|action|poster)="\/(?!\/)/g, (m, attr, i) => (html.startsWith(b + '/', i + attr.length + 2) ? m : `${attr}="${b}/`))
          .replace(/\bsrcset="([^"]*)"/g, (m, v) => `srcset="${v.replace(/(^|, )\/(?!\/)/g, `$1${b}/`)}"`);
        await writeFile(f, out);
      }
    },
  },
};

// Bài đã gộp vào bài khác (tránh hai bài tranh một từ khóa): link cũ tự chuyển sang bài mới, không vào sitemap
const MERGED = {
  'dau-co-sau-khi-tap-co-nen-tap-tiep': 'doms-dau-co-tre-la-gi',
  'cardio-hay-ta-cho-nu-giam-can': 'chay-bo-hay-tap-ta-giam-mo-tot-hon',
  'lich-tap-6-ngay-ppl-ai-nen-ai-khong': 'push-pull-legs-la-gi-ppl-3-va-6-buoi',
  'dan-van-phong-can-bao-nhieu-calo': 'tinh-tdee-calo-moi-ngay',
};

export default defineConfig({
  redirects: Object.fromEntries(Object.entries(MERGED).map(([a, b]) => [`/blog/${a}`, `${base.replace(/\/$/, '')}/blog/${b}/`])), // đích phải có base: Astro không tự gắn vào thẻ refresh
  site: process.env.SITE_URL || SITE.url,
  base,
  // Tải trước HTML các link đang hiện trên màn hình (Safari/iPhone cũng chạy)
  prefetch: { prefetchAll: true, defaultStrategy: 'viewport' },
  integrations: [sitemap({ filter: (page) => !page.includes('/404') && !page.includes('/admin') && !Object.keys(MERGED).some((s) => page.includes(`/blog/${s}/`)), serialize: (item) => { const d = blogDates[item.url.match(/\/blog\/([^/]+)\/$/)?.[1]]; if (d) item.lastmod = new Date(d).toISOString(); return item; } }), prefixBase],
});
