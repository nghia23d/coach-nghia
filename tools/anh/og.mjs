// Ảnh chia sẻ mạng xã hội 1200×630, màu và font lấy từ web: CHROME=<đường dẫn Chrome> node tools/anh/og.mjs
// → public/assets/og.jpg (cả web), og-co-the.jpg (công cụ cơ thể, dùng ảnh bảy dáng người của tools/3d/doi-hinh.mjs)
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
const data = (loai, p) => `data:${loai};base64,${readFileSync(p).toString('base64')}`, font = (p) => `url(${data('font/woff2', `node_modules/${p}`)})`;
const css = readFileSync('src/styles/tokens.css', 'utf8'), mau = (k) => css.match(new RegExp(`--${k}:\\s*(#[0-9A-F]+)`, 'i'))[1];
const VI = 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9';
const chu = (ten, tep, them) => ['vietnamese', 'latin'].map((v) => `@font-face{font-family:${ten};${them};src:${font(tep.replace('*', v))};unicode-range:${v === 'latin' ? 'U+0000-00FF' : VI}}`).join('');
const CHUNG = `<style>${chu('I', '@fontsource-variable/inter/files/inter-*-wght-normal.woff2', 'font-weight:100 900')}${chu('P', '@fontsource/noto-serif-display/files/noto-serif-display-*-400-italic.woff2', 'font-style:italic')}
body{margin:0;width:1200px;height:630px;position:relative;overflow:hidden;color:#fff;font-family:I}h1{margin:0;font:800 80px/1.12 I;letter-spacing:-.035em}h1 i{font:italic 400 1.09em/1 P;letter-spacing:-.015em}p{margin:0;font-size:28px;line-height:1.45}.l{font:700 30px I}</style>`;
const ANH = {
  'og.jpg': `${CHUNG}<style>body{background:${mau('block')}}.l{position:absolute;left:64px;top:60px}h1{position:absolute;left:64px;top:166px;width:640px}h1 i{color:#ACC4F9}p{position:absolute;left:64px;top:468px;width:560px}img{position:absolute;right:40px;top:30px;width:520px}</style>
    <div class="l">Nghĩa PT.</div><h1>PT cho người ngồi <i>8&nbsp;tiếng</i> một&nbsp;ngày.</h1><p>Từng ngồi code 10 năm. Giờ là PT.<br>TP.HCM và online.</p><img src="${data('image/webp', 'public/assets/nhan-vat/hero-ta.webp')}">`,
  'og-co-the.jpg': `${CHUNG}<style>body{background:radial-gradient(46% 62% at 50% 74%,rgba(47,100,223,.55),transparent 72%),url(${data('image/svg+xml', 'public/assets/sao.svg')}),${mau('bg')};text-align:center}h1{padding-top:44px;font-size:76px}h1 i{color:${mau('hl')}}p{margin-top:10px;color:${mau('muted')}}
    img{position:absolute;left:50%;bottom:26px;width:880px;transform:translateX(-50%);z-index:2}.s{position:absolute;inset:auto 0 0;height:64px;background:linear-gradient(#0F184F,#22358E);clip-path:polygon(9% 0,91% 0,100% 100%,0 100%)}</style>
    <h1>Phân tích <i>cơ thể</i></h1><p>Nhập số đo, thấy dáng người, % mỡ, BMI và calo của bạn. Miễn phí.</p><div class="s"></div><img src="${data('image/webp', 'public/assets/nguoi/doi-hinh.webp')}">`,
};
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
for (const [ten, html] of Object.entries(ANH)) {
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.setContent(html); await p.evaluate(() => document.fonts.ready);
  await sharp(await p.screenshot()).jpeg({ quality: 85 }).toFile(`public/assets/${ten}`);
}
await b.close(); console.log('Xong', Object.keys(ANH).join(', '));
