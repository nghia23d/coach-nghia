// Gắn ảnh chụp thật (PNG tạo bằng AI) vào bài blog, thay cho ảnh bảng/danh sách cũ.
// Dùng: node tools/anh/gan-anh-that.mjs <thư mục PNG> <manifest.jsonl...>
//   PNG đặt tên <slug>__<tên ảnh>.png; manifest mỗi dòng {"slug","file","alt"}.
// Việc làm: PNG → public/assets/blog/<slug>/<file>.webp (rộng 1200), spec đổi type "photo" (tao-anh.mjs không vẽ lại),
// mô tả ảnh trong bài đổi thành "Ảnh minh họa: <alt>" (khung ảnh hiện mô tả này làm chú thích).
import sharp from 'sharp';
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
const [dir, ...mans] = process.argv.slice(2);
const alts = new Map(mans.flatMap((m) => readFileSync(m, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l))).map((x) => [`${x.slug}__${x.file.replace(/\.webp$/, '')}`, x.alt]));
let n = 0;
for (const f of readdirSync(dir).filter((f) => f.endsWith('.png'))) {
  const key = f.slice(0, -4), [slug, name] = key.split('__'), file = `${name}.webp`, alt = alts.get(key);
  const specP = `tools/anh/specs/${slug}.json`, mdP = `src/content/blog/${slug}.md`;
  if (!alt || !existsSync(specP) || !existsSync(mdP)) { console.log(`bỏ qua ${f}: thiếu ${!alt ? 'mô tả trong manifest' : 'bài/spec'}`); continue; }
  const spec = JSON.parse(readFileSync(specP, 'utf8')), s = spec.find((x) => x.file === file);
  if (!s) { console.log(`bỏ qua ${f}: spec không có ${file}`); continue; }
  if (s.type === 'photo') continue; // đã gắn
  try { await sharp(`${dir}/${f}`).resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 80 }).toFile(`public/assets/blog/${slug}/${file}`); }
  catch (e) { console.log(`✗ ${f}: file ảnh hỏng (${e.message}), cần tạo lại`); continue; }
  Object.keys(s).forEach((k) => k !== 'file' && delete s[k]); Object.assign(s, { type: 'photo', alt });
  writeFileSync(specP, JSON.stringify(spec, null, 2) + '\n');
  const md = readFileSync(mdP, 'utf8'), re = new RegExp(`!\\[[^\\]]*\\]\\((/assets/blog/${slug}/${file.replace('.', '\\.')})\\)`);
  if (!re.test(md)) { console.log(`! ${slug}: không thấy ảnh ${file} trong bài`); continue; }
  writeFileSync(mdP, md.replace(re, `![Ảnh minh họa: ${alt.replace(/[[\]]/g, '')}]($1)`));
  n++;
}
console.log(`Đã gắn ${n} ảnh.`);
