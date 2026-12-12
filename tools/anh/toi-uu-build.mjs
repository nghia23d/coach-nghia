// Tối ưu ảnh sau khi build (gọi từ astro.config.mjs), tự chạy cho mọi ảnh kể cả ảnh mới thêm qua CMS:
// - ?v= theo nội dung từng file: deploy lại không bắt khách tải lại ảnh không đổi.
// - Bản nhỏ 160/480/720/960px + srcset/sizes: điện thoại không phải tải ảnh 1200px cho khung 360px.
// - Gắn width/height (không nhảy bố cục), loading="lazy", decoding="async" nếu thiếu.
// - Nền màu chủ đạo của ảnh làm chỗ giữ: chưa tải xong vẫn thấy màu, không thấy ô trống.
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir, copyFile, access } from 'node:fs/promises';
import { join, dirname } from 'node:path';

const WIDTHS = [160, 480, 720, 960];
const CACHE = new URL('./.cache/build/', import.meta.url).pathname;
const info = new Map();

/** Thông tin một ảnh trong dist: mã nội dung, kích thước, màu nền, các bản nhỏ đã tạo. */
async function anh(root, src) {
  if (info.has(src)) return info.get(src);
  const p = (async () => {
    const file = join(root, src);
    const buf = await readFile(file).catch(() => null);
    if (!buf) return null;
    const hash = createHash('md5').update(buf).digest('hex').slice(0, 10);
    const img = sharp(buf);
    const m = await img.metadata();
    const { dominant } = await img.stats();
    const bg = m.hasAlpha ? '' : '#' + [dominant.r, dominant.g, dominant.b].map((n) => n.toString(16).padStart(2, '0')).join('');
    const variants = [];
    if (/\.(webp|jpe?g|png)$/i.test(src)) {
      for (const w of WIDTHS.filter((w) => w < m.width * 0.85)) {
        const name = src.replace(/\.(\w+)$/, `-w${w}.webp`);
        const cached = join(CACHE, `${hash}-${w}.webp`);
        if (!(await access(cached).then(() => true, () => false))) {
          await mkdir(CACHE, { recursive: true });
          await sharp(buf).resize({ width: w }).webp({ quality: 72, effort: 5 }).toFile(cached);
        }
        await mkdir(dirname(join(root, name)), { recursive: true });
        await copyFile(cached, join(root, name));
        variants.push([name, w]);
      }
    }
    return { hash, w: m.width, h: m.height, bg, variants };
  })();
  info.set(src, p);
  return p;
}

const attr = (tag, a) => tag.match(new RegExp(`\\s${a}="([^"]*)"`))?.[1];
const add = (tag, s) => tag.replace(/\s*\/?>$/, ` ${s}>`);

/** Viết lại mọi <img> trỏ vào /assets/ trong một trang HTML. */
export async function toiUuHtml(root, html) {
  const tags = [...new Set(html.match(/<img\s[^>]*>/g) || [])];
  for (const tag of tags) {
    const src = attr(tag, 'src');
    if (!src?.startsWith('/assets/') || attr(tag, 'srcset')) continue;
    const path = src.split('?')[0];
    const a = await anh(root, path);
    if (!a) continue;
    let t = tag.replace(`src="${src}"`, `src="${path}?v=${a.hash}"`);
    if (!attr(t, 'width')) t = add(t, `width="${a.w}" height="${a.h}"`);
    if (!attr(t, 'loading') && !attr(t, 'fetchpriority')) t = add(t, 'loading="lazy"');
    if (!attr(t, 'decoding')) t = add(t, 'decoding="async"');
    if (a.bg && !attr(t, 'style')) t = add(t, `style="background:${a.bg}"`);
    if (a.variants.length) {
      const set = [...a.variants.map(([n, w]) => `${n}?v=${a.hash} ${w}w`), `${path}?v=${a.hash} ${a.w}w`].join(', ');
      // width khai báo nhỏ hơn ảnh gốc (avatar, nhân vật) thì đó là cỡ hiển thị; còn lại để trình duyệt tự đo (sizes=auto, chỉ áp cho ảnh lazy)
      const shown = Number(attr(t, 'width'));
      const sizes = attr(t, 'sizes') ? '' : shown && shown < a.w * 0.8 ? `sizes="${shown}px"` : 'sizes="auto, 100vw"';
      t = add(t, `srcset="${set}"${sizes ? ' ' + sizes : ''}`);
    }
    html = html.split(tag).join(t);
  }
  return html;
}

/** ?v= theo nội dung cho mọi đường dẫn /assets/ còn lại (CSS url(), poster, href, video...). Có thể đã gắn base phía trước. */
const ASSET = /(["(])((?:\/[\w-]+)?)(\/assets\/[^"')?\s]+\.(?:webp|jpg|png|svg|mp4))(?:\?v=\w+)?(?=["')])/g;
export async function maPhienBan(root, text) {
  const v = {};
  for (const m of text.matchAll(ASSET)) {
    if (m[3] in v) continue;
    const buf = await readFile(join(root, m[3])).catch(() => null);
    v[m[3]] = buf && createHash('md5').update(buf).digest('hex').slice(0, 10);
  }
  return text.replace(ASSET, (all, q, pre, p) => (v[p] ? `${q}${pre}${p}?v=${v[p]}` : all));
}
