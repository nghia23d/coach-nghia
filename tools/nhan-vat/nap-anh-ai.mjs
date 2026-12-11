// Nạp ảnh tạo bằng AI (ChatGPT qua Codex) từ brand/nhan-vat-ai/*.webp (hoặc .png) vào web:
// - nv-*.png, ref.png → public/assets/nhan-vat/<tên>.webp (nhân vật Nghĩa PT)
// - goal-*.png, prog-*.png, scene-phong-tap.png → public/assets/anh/*.webp
// - bn-*.png → brand/anh-goc/bn-*.jpg (nền cho banner, chạy tiếp npm run banner)
// Chạy: npm run nap-anh
import { readdirSync, existsSync, mkdirSync } from 'node:fs';
import sharp from 'sharp';
const SRC = 'brand/nhan-vat-ai';
const NV = { 'ref.webp': ['hero'], 'nv-nghieng.webp': ['nghieng', 'khoanh-tay'], 'nv-ban-lam-viec.webp': ['ban-lam-viec'], 'nv-chi-tay.webp': ['chi-tay'], 'nv-dien-thoai.webp': ['dien-thoai'], 'nv-ca-phe.webp': ['ca-phe'], 'nv-avatar.webp': ['avatar'], 'nv-truoc.webp': ['truoc'], 'nv-sau.webp': ['sau'] };
const ANH = { 'goal-dau-lung.webp': ['dau-lung', 900, 1100], 'goal-giam-mo.webp': ['giam-mo', 900, 1100], 'goal-tang-co.webp': ['tang-co', 900, 1100], 'goal-nu-tap-ta.webp': ['nu-tap-ta', 900, 1100], 'prog-kem-1-1.webp': ['kem-1-1', 900, 560], 'prog-online.webp': ['online', 900, 560], 'prog-giao-an.webp': ['giao-an', 900, 560], 'scene-phong-tap.webp': ['phong-tap', 1800, 700] };
mkdirSync('public/assets/nhan-vat', { recursive: true }); mkdirSync('public/assets/anh', { recursive: true }); mkdirSync('brand/anh-goc', { recursive: true });
let n = 0;
for (const f of readdirSync(SRC)) {
  const p = `${SRC}/${f}`;
  for (const name of NV[f] || []) { await sharp(p).resize(700).webp({ quality: 84 }).toFile(`public/assets/nhan-vat/${name}.webp`); n++; }
  if (f.startsWith('nv-') && !NV[f]) { await sharp(p).resize(700).webp({ quality: 84 }).toFile(`public/assets/nhan-vat/${f.slice(3).replace(/\.(png|webp)$/, '')}.webp`); n++; }
  if (ANH[f]) { const [name, w, h] = ANH[f]; await sharp(p).resize(w, h, { fit: 'cover', position: 'attention' }).webp({ quality: 80 }).toFile(`public/assets/anh/${name}.webp`); n++; }
  if (/^bn-\d\.(png|webp)$/.test(f)) { await sharp(p).resize(1920, 760, { fit: 'cover' }).jpeg({ quality: 88 }).toFile(`brand/anh-goc/${f.replace(/\.(png|webp)$/, '.jpg')}`); n++; }
}
console.log(`Đã nạp ${n} ảnh.`);
// Ảnh minh họa riêng từng bài: brand/thumb-goc/<slug>.png → brand/thumb/<slug>.webp (1600 rộng, đủ nét cho ảnh bìa)
import { mkdirSync as mk2 } from 'node:fs';
mk2('brand/thumb', { recursive: true });
let t = 0;
if (existsSync('brand/thumb-goc')) for (const f of readdirSync('brand/thumb-goc').filter((x) => /\.(png|webp)$/.test(x))) {
  const out = `brand/thumb/${f.replace(/\.(png|webp)$/, '.webp')}`;
  if (existsSync(out)) continue;
  await sharp(`brand/thumb-goc/${f}`).resize(1600, 900, { fit: 'cover' }).webp({ quality: 82 }).toFile(out); t++;
}
console.log(`Đã nạp ${t} ảnh minh họa bài viết.`);
