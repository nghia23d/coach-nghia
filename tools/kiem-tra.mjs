// Kiểm tra bài blog: số từ, ảnh, spec ảnh, tên bài tập. Chạy: npm run kiem-tra [slug...]
import { readFileSync, readdirSync, existsSync } from 'node:fs';
const CATS = JSON.parse(readFileSync('src/data/categories.json', 'utf8')).map((c) => c.id);
const POSES = new Set(JSON.parse(readFileSync('src/data/nhan-vat.json', 'utf8')).map((p) => p.id));
const EX = new Set(readFileSync('tools/anh/exercise-names.txt', 'utf8').split('\n').map((l) => l.split(' | ')[0]));
const only = process.argv.slice(2);
const files = readdirSync('src/content/blog').filter((f) => f.endsWith('.md') && (!only.length || only.includes(f.slice(0, -3))));
let bad = 0;
for (const f of files) {
  const slug = f.slice(0, -3), src = readFileSync(`src/content/blog/${f}`, 'utf8');
  const [, fm = '', body = ''] = src.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) || [];
  const get = (k) => (fm.match(new RegExp(`^${k}:\\s*"?(.*?)"?\\s*$`, 'm')) || [])[1] || '';
  const err = [];
  const words = body.replace(/!\[[^\]]*\]\([^)]*\)|\[([^\]]*)\]\([^)]*\)/g, '$1').split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
  if (words < 1300) err.push(`chỉ ${words} từ (cần ≥1300)`);
  if (!CATS.includes(get('category'))) err.push(`category sai: ${get('category')}`);
  if (get('title').length > 65) err.push(`title dài ${get('title').length}`);
  const d = get('description').length; if (d < 120 || d > 170) err.push(`description ${d} ký tự`);
  // cover tùy chọn (không có thì web tự ghép ảnh nhân vật); có thì phải đúng đường dẫn
  if (get('cover') && get('cover') !== `/assets/blog/${slug}/cover.webp`) err.push('cover sai đường dẫn');
  if (get('pose') && !POSES.has(get('pose'))) err.push(`pose không có trong src/data/nhan-vat.json: ${get('pose')}`);
  const imgs = [...body.matchAll(/!\[([^\]]*)\]\(([^)]+)\)/g)];
  if (imgs.length < 2 || imgs.length > 3) err.push(`${imgs.length} ảnh trong bài (cần 2–3)`);
  if (imgs.some((m) => !m[1].trim())) err.push('ảnh thiếu alt');
  if (/—/.test(body)) err.push('có gạch ngang dài —');
  if (!/^## Nguồn tham khảo/m.test(body)) err.push('thiếu mục Nguồn tham khảo');
  if (!/^## Câu hỏi thường gặp/m.test(body)) err.push('thiếu mục Câu hỏi thường gặp');
  const specPath = `tools/anh/specs/${slug}.json`;
  if (!existsSync(specPath)) err.push('thiếu spec ảnh');
  else {
    const spec = JSON.parse(readFileSync(specPath, 'utf8')), names = spec.map((s) => s.file);
    if (get('cover') && !names.includes('cover.webp')) err.push('spec thiếu cover.webp');
    for (const m of imgs) { const n = m[2].split('/').pop(); if (!m[2].startsWith(`/assets/blog/${slug}/`) || !names.includes(n)) err.push(`ảnh ${m[2]} không có trong spec`); }
    for (const s of spec) if (s.type === 'exercise' && !EX.has(s.id)) err.push(`bài tập không có: ${s.id}`);
  }
  for (const m of body.matchAll(/\]\((\/blog\/[^)]+)\)/g)) { const s = m[1].split('/')[2]; if (!existsSync(`src/content/blog/${s}.md`)) err.push(`link nội bộ chưa có bài: ${m[1]}`); }
  console.log(`${err.length ? '✗' : '✓'} ${slug} (${words} từ)${err.length ? '\n   - ' + err.join('\n   - ') : ''}`);
  bad += !!err.length;
}
console.log(`\n${files.length - bad}/${files.length} bài đạt.`);
process.exitCode = bad ? 1 : 0;
