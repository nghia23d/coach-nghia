// Tạo ảnh blog từ spec: node tools/anh/tao-anh.mjs [slug...] [--force]
// Đọc tools/anh/specs/<slug>.json → public/assets/blog/<slug>/*.webp
// Loại ảnh: cover (bìa có nhân vật Gym Nghĩa), table, bars, steps (infographic), exercise (ảnh động tác từ free-exercise-db, Unlicense).
// Cần Chrome: đặt CHROME=<đường dẫn> nếu Playwright chưa cài trình duyệt (npx playwright-core install chromium).
import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
const require = createRequire(import.meta.url);
const { peep } = require('../nhan-vat/peep.cjs');

const args = process.argv.slice(2), force = args.includes('--force'), only = args.filter((a) => !a.startsWith('--'));
const CATS = Object.fromEntries(JSON.parse(readFileSync('src/data/categories.json', 'utf8')).map((c) => [c.id, c]));
// Dáng nhân vật theo danh mục, xoay vòng theo bài để bìa không lặp
const POSES = {
  'dan-van-phong': [['Device', 'Concerned'], ['MediumBW', 'Tired'], ['Coffee', 'Calm'], ['EasingBW', 'Cheeky']],
  'lich-tap': [['SportyShirt', 'Driven'], ['CrossedArmsBW', 'Smile'], ['WalkingBW', 'SmileBig'], ['RoboDanceBW', 'SmileLol']],
  'dinh-duong': [['Coffee', 'EatingHappy'], ['EasingBW', 'Smile'], ['ShirtPantsBW', 'SmileBig'], ['PointingFingerBW', 'Explaining']],
  'ai-tap-luyen': [['Device', 'SmileBig'], ['PointingUp', 'Explaining'], ['Geek', 'Smile'], ['Gaming', 'Driven']],
  'the-hinh': [['SportyShirt', 'Driven'], ['CrossedArmsBW', 'Serious'], ['RoboDanceBW', 'SmileTeeth'], ['WalkingBW', 'Driven']],
  'suc-khoe': [['ShirtPantsBW', 'Calm'], ['Coffee', 'Smile'], ['PointingFingerBW', 'Explaining'], ['EasingBW', 'SmileNM']],
  'hoi-dap': [['PointingUp', 'Explaining'], ['Coffee', 'SmileBig'], ['SportyShirt', 'Cheeky'], ['Device', 'Smile']],
  'kien-thuc': [['PointingFingerBW', 'Explaining'], ['Geek', 'Calm'], ['SportyShirt', 'Smile'], ['PointingUp', 'Driven']],
  'thuc-pham-bo-sung': [['PointingFingerBW', 'Explaining'], ['SportyShirt', 'Smile'], ['PointingUp', 'Explaining'], ['CrossedArmsBW', 'Calm']],
};
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// Font nhúng base64: trang dựng bằng setContent không đọc được file:// 
const font = (pkg, f) => `url(data:font/woff2;base64,${readFileSync(`node_modules/${pkg}/files/${f}`).toString('base64')})`;
const BC = '@fontsource/kanit', BV = '@fontsource/be-vietnam-pro';
const TOKENS = readFileSync('src/styles/tokens.css', 'utf8'), mau = (k) => TOKENS.match(new RegExp(`--${k}:\\s*(#[0-9A-Fa-f]{6})`))[1];
const ACC = mau('accent'), ACC_CHU = mau('accent-ink');
const CSS = `
${[700, 800].map((w) => `@font-face{font-family:D;font-style:italic;font-weight:${w};src:${font(BC, `kanit-vietnamese-${w}-italic.woff2`)};unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB}@font-face{font-family:D;font-style:italic;font-weight:${w};src:${font(BC, `kanit-latin-${w}-italic.woff2`)};unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212,U+FEFF,U+FFFD}`).join('')}
${[400, 700].map((w) => `@font-face{font-family:B;font-weight:${w};src:${font(BV, `be-vietnam-pro-vietnamese-${w}-normal.woff2`)};unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB}@font-face{font-family:B;font-weight:${w};src:${font(BV, `be-vietnam-pro-latin-${w}-normal.woff2`)};unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212,U+FEFF,U+FFFD}`).join('')}
*{box-sizing:border-box;margin:0}body{background:#0F1115;color:#F1F5F9;font-family:B,sans-serif}
#c{position:relative;overflow:hidden;background:radial-gradient(110% 90% at 90% 20%,#1F232C 0,#13171E 62%)}
.brand{font:italic 800 24px D;letter-spacing:.02em}.brand b{color:${ACC}}
.pill{display:inline-block;padding:9px 18px;border-radius:99px;background:${ACC}24;color:${ACC_CHU};font:700 20px B}
h1{font:italic 800 60px/1.18 D}h2{font:italic 800 44px/1.2 D;text-transform:uppercase;margin-bottom:28px}
.note{color:#A6ABB4;font-size:20px;margin-top:22px}
.grid{position:absolute;inset:0;background-image:linear-gradient(rgba(241,245,249,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(241,245,249,.05) 1px,transparent 1px);background-size:60px 60px;mask:linear-gradient(90deg,transparent,#000 60%)}
table{width:100%;border-collapse:collapse;font-size:24px}th{text-align:left;color:${ACC_CHU};font-weight:700;font-size:20px;text-transform:uppercase;letter-spacing:.06em;padding:0 18px 14px}
td{padding:18px;border-top:1px solid rgba(241,245,249,.1)}td:first-child{font-weight:700}tr:nth-child(odd) td{background:rgba(255,255,255,.025)}
.bar{display:grid;grid-template-columns:260px 1fr 120px;align-items:center;gap:20px;font-size:24px;margin:14px 0}.bar i{display:block;height:34px;border-radius:10px;background:linear-gradient(90deg,${ACC},${ACC_CHU})}.bar b{text-align:right;font:italic 800 34px D}
.step{display:grid;grid-template-columns:64px 1fr;gap:22px;align-items:center;font-size:26px;padding:16px 0;border-top:1px solid rgba(241,245,249,.1)}.step span{width:64px;height:64px;border-radius:50%;display:grid;place-items:center;background:${ACC};color:#0F1115;font:italic 800 32px D}
.ex{display:grid;grid-template-columns:1fr 1fr;gap:18px}.ex figure{position:relative;border-radius:18px;overflow:hidden;background:#fff}.ex img{width:100%;display:block}.ex figcaption{position:absolute;left:14px;top:14px;background:#0F1115;color:#F1F5F9;padding:8px 14px;border-radius:99px;font:700 18px B}
.cues{display:flex;flex-wrap:wrap;gap:12px;margin-top:20px}.cues span{padding:10px 16px;border:1px solid rgba(241,245,249,.18);border-radius:99px;font-size:20px}.cues span::before{content:"✓ ";color:${ACC};font-weight:800}
`;
const frame = (inner, w = 1200) => `<!doctype html><meta charset="utf-8"><style>${CSS}</style><div id="c" style="width:${w}px;padding:56px 60px">${inner}<div class="brand" style="margin-top:34px;font-size:18px;color:#A6ABB4">NGHĨA PT<b>.</b></div></div>`;

// Ảnh nhân vật AI theo danh mục (public/assets/nhan-vat/<tên>.webp). Thiếu ảnh thì dùng Open Peeps như cũ.
// Bể ảnh nhân vật theo danh mục: đọc từ src/data/nhan-vat.json (một nguồn dùng chung với web và CMS)
const POSE_LIB = JSON.parse(readFileSync('src/data/nhan-vat.json', 'utf8'));
const AI_POSE = Object.fromEntries(Object.keys(CATS).map((c) => [c, POSE_LIB.filter((p) => p.danhMuc.includes(c)).map((p) => p.id)]));
// Ảnh minh họa riêng cho từng bài: brand/thumb/<slug>.webp (tạo bằng AI, cảnh bên phải, trái để trống cho tiêu đề)
function coverThumb(post, slug) {
  const f = `brand/thumb/${slug}.webp`;
  if (!existsSync(f)) return null;
  const t = post.title.length > 52 ? 52 : 60;
  return `<!doctype html><meta charset="utf-8"><style>${CSS}</style><div id="c" style="width:1200px;height:675px;padding:56px 60px;display:flex;flex-direction:column;background:#13171E">
<img src="data:image/webp;base64,${readFileSync(f).toString('base64')}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">
<div style="position:absolute;inset:0;background:#13171E;mix-blend-mode:lighten"></div>
<div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(22,25,31,.95) 0%,rgba(22,25,31,.82) 38%,rgba(22,25,31,0) 62%)"></div>
<h1 style="position:relative;width:560px;margin-top:auto;font-size:${t}px;text-shadow:0 2px 16px rgba(0,0,0,.5)">${esc(post.title)}</h1><div class="brand" style="position:relative;margin-top:28px">NGHĨA PT<b>.</b></div></div>`;
}
function cover(post, i, pose) {
  const list = (pose ? [pose] : AI_POSE[post.category] || []).filter((n) => existsSync(`public/assets/nhan-vat/${n}.webp`));
  const t = post.title.length > 52 ? 52 : 62;
  const head = `<!doctype html><meta charset="utf-8"><style>${CSS}</style><div id="c" style="width:1200px;height:675px;padding:56px 60px;display:flex;flex-direction:column"><div class="grid"></div>`;
  const foot = `<h1 style="position:relative;width:640px;margin-top:auto;font-size:${t}px">${esc(post.title)}</h1><div class="brand" style="position:relative;margin-top:30px">NGHĨA PT<b>.</b></div></div>`;
  if (list.length) {
    const src = `data:image/webp;base64,${readFileSync(`public/assets/nhan-vat/${list[i % list.length]}.webp`).toString('base64')}`;
    return `${head}<img src="${src}" style="position:absolute;right:0;bottom:0;height:675px;width:auto;-webkit-mask:linear-gradient(90deg,transparent,#000 18%);mask:linear-gradient(90deg,transparent,#000 18%)"><div style="position:absolute;inset:0;background:#13171E;mix-blend-mode:lighten"></div>${foot}`;
  }
  const [body, face] = POSES[post.category][i % 4];
  const svg = peep({ body, face }).replace('<svg', '<svg id="pp" style="width:100%;height:100%;overflow:visible"');
  return `${head}<div style="position:absolute;right:-60px;bottom:-170px;width:560px;height:560px;border-radius:50%;background:${ACC}"></div><div style="position:absolute;right:20px;bottom:0;width:420px;height:560px">${svg}</div>${foot}
<script>const s=document.getElementById('pp'),b=s.getBBox();const h=Math.min(b.height,b.width*1.25);s.setAttribute('viewBox',[b.x,b.y,b.width,h].join(' '));s.setAttribute('preserveAspectRatio','xMidYMax meet')</script>`;
}
const table = (s) => frame(`<h2>${esc(s.title)}</h2><table><tr>${s.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>${s.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>${s.note ? `<p class="note">${esc(s.note)}</p>` : ''}`);
function bars(s) {
  const max = Math.max(...s.items.map((x) => +x.value));
  return frame(`<h2>${esc(s.title)}</h2>${s.items.map((x) => `<div class="bar"><span>${esc(x.label)}</span><i style="width:${Math.max(3, (x.value / max) * 100)}%"></i><b>${esc(x.value)}${esc(s.unit || '')}</b></div>`).join('')}${s.note ? `<p class="note">${esc(s.note)}</p>` : ''}`);
}
const steps = (s) => frame(`<h2>${esc(s.title)}</h2>${s.items.map((x, i) => `<div class="step"><span>${i + 1}</span><div>${esc(x)}</div></div>`).join('')}${s.note ? `<p class="note">${esc(s.note)}</p>` : ''}`);
async function exercise(s) {
  const dir = 'tools/anh/.cache';
  mkdirSync(dir, { recursive: true });
  const src = [];
  for (const n of [0, 1]) {
    const f = `${dir}/${s.id}-${n}.jpg`;
    if (!existsSync(f)) {
      const r = await fetch(`https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/${s.id}/${n}.jpg`);
      if (!r.ok) throw new Error(`Không tải được ảnh bài tập ${s.id}/${n}: ${r.status}`);
      writeFileSync(f, Buffer.from(await r.arrayBuffer()));
    }
    src.push(`data:image/jpeg;base64,${readFileSync(f).toString('base64')}`);
  }
  return frame(`<h2>${esc(s.label)}</h2><div class="ex"><figure><img src="${src[0]}"><figcaption>Bắt đầu</figcaption></figure><figure><img src="${src[1]}"><figcaption>Kết thúc</figcaption></figure></div>${s.cues?.length ? `<div class="cues">${s.cues.map((c) => `<span>${esc(c)}</span>`).join('')}</div>` : ''}`);
}

const posts = readdirSync('tools/anh/specs').filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).filter((s) => !only.length || only.includes(s));
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const page = await browser.newPage({ deviceScaleFactor: 1 });
let n = 0, fail = 0;
for (const [pi, slug] of posts.entries()) {
  const md = `src/content/blog/${slug}.md`;
  if (!existsSync(md)) { console.log(`bỏ qua ${slug}: chưa có bài`); continue; }
  const fm = readFileSync(md, 'utf8').split('---')[1];
  const post = { title: (fm.match(/^title:\s*"?(.*?)"?\s*$/m) || [])[1], category: (fm.match(/^category:\s*(\S+)/m) || [])[1], pose: (fm.match(/^pose:\s*(\S+)/m) || [])[1] };
  const out = `public/assets/blog/${slug}`;
  mkdirSync(out, { recursive: true });
  for (const s of JSON.parse(readFileSync(`tools/anh/specs/${slug}.json`, 'utf8'))) {
    const file = `${out}/${s.file}`;
    if (s.type === 'photo') continue; // ảnh chụp thật (tạo bằng AI ngoài công cụ này), không vẽ lại
    if (!force && existsSync(file)) continue;
    try {
      const html = s.type === 'cover' ? (coverThumb(post, slug) || cover(post, pi, s.pose || post.pose)) : s.type === 'table' ? table(s) : s.type === 'bars' ? bars(s) : s.type === 'steps' ? steps(s) : await exercise(s);
      await page.setContent(html, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      const png = await page.locator('#c').screenshot();
      await sharp(png).webp({ quality: 82 }).toFile(file);
      n++;
    } catch (e) { fail++; console.log(`✗ ${slug}/${s.file}: ${e.message}`); }
  }
}
await browser.close();
console.log(`Đã tạo ${n} ảnh${fail ? `, lỗi ${fail}` : ''}.`);
process.exitCode = fail ? 1 : 0;
