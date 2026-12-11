// Rà SEO toàn bộ trang đã build: node tools/seo-check.mjs (chạy sau npm run build)
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const root = 'dist', pages = [];
(function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (f === 'index.html' || f === '404.html') pages.push(p); } })(root);
const titles = new Map(), descs = new Map(), issues = [];
const txt = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim();
for (const f of pages) {
  const h = readFileSync(f, 'utf8'), u = '/' + f.slice(5).replace(/index\.html$/, '');
  const e = [];
  if (/<meta name="robots" content="noindex/.test(h) && !u.includes('404')) continue; // trang không cho index (vd /admin/) thì bỏ qua
  const t = txt((h.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '');
  const d = (h.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
  if (!t) e.push('thiếu title'); else if (t.length > 65) e.push(`title ${t.length} ký tự`);
  if (!d) e.push('thiếu description'); else if (d.length < 70 || d.length > 170) e.push(`description ${d.length} ký tự`);
  titles.set(t, [...(titles.get(t) || []), u]); descs.set(d, [...(descs.get(d) || []), u]);
  const h1 = (h.match(/<h1[\s>]/g) || []).length; if (h1 !== 1) e.push(`${h1} thẻ h1`);
  const lv = [...h.matchAll(/<h([1-6])[\s>]/g)].map((m) => +m[1]);
  for (let i = 1; i < lv.length; i++) if (lv[i] > lv[i - 1] + 1) { e.push(`nhảy cấp tiêu đề h${lv[i - 1]}→h${lv[i]}`); break; }
  if (!u.includes('404') && !/<link rel="canonical"/.test(h)) e.push('thiếu canonical');
  if (!/property="og:image"/.test(h)) e.push('thiếu og:image');
  const noAlt = [...h.matchAll(/<img(?![^>]*\balt=)[^>]*>/g)].length; if (noAlt) e.push(`${noAlt} ảnh thiếu alt`);
  if (!/<html lang="vi"/.test(h)) e.push('thiếu lang');
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { JSON.parse(m[1]); } catch { e.push('JSON-LD lỗi cú pháp'); } }
  if (e.length) issues.push(`${u}: ${e.join('; ')}`);
}
for (const [t, us] of titles) if (us.length > 1) issues.push(`title trùng "${t}": ${us.join(', ')}`);
for (const [d, us] of descs) if (d && us.length > 1) issues.push(`description trùng: ${us.join(', ')}`);
const sm = existsSync('dist/sitemap-0.xml') ? (readFileSync('dist/sitemap-0.xml', 'utf8').match(/<loc>/g) || []).length : 0;
console.log(`${pages.length} trang, sitemap ${sm} URL\n` + (issues.length ? issues.join('\n') : 'Không có lỗi.'));
process.exitCode = issues.length ? 1 : 0;
