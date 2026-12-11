// Ảnh chia sẻ mạng xã hội 1200×630: node tools/anh/og.mjs → public/assets/og.jpg
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
const f = (p) => `url(data:font/woff2;base64,${readFileSync(`node_modules/${p}`).toString('base64')})`;
const hero = `data:image/webp;base64,${readFileSync('public/assets/nhan-vat/hero.webp').toString('base64')}`;
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(`<style>@font-face{font-family:K;font-style:italic;font-weight:800;src:${f('@fontsource/kanit/files/kanit-vietnamese-800-italic.woff2')};unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9}
@font-face{font-family:K;font-style:italic;font-weight:800;src:${f('@fontsource/kanit/files/kanit-latin-800-italic.woff2')};unicode-range:U+0000-00FF}
@font-face{font-family:V;src:${f('@fontsource/be-vietnam-pro/files/be-vietnam-pro-vietnamese-400-normal.woff2')};unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9}
@font-face{font-family:V;src:${f('@fontsource/be-vietnam-pro/files/be-vietnam-pro-latin-400-normal.woff2')};unicode-range:U+0000-00FF}
body{margin:0;width:1200px;height:630px;background:radial-gradient(90% 100% at 85% 30%,#0d1f4d,#070B16 60%);color:#F5F3F0;font-family:V;position:relative;overflow:hidden}
h1{position:absolute;left:64px;top:150px;margin:0;font:italic 800 78px/1.15 K;text-transform:uppercase;width:680px}h1 b{color:#2B6AF5}
p{position:absolute;left:64px;top:430px;width:620px;font-size:28px;line-height:1.4;color:#9AA6BF;margin:0}.l{position:absolute;left:64px;top:60px;font:italic 800 30px K}.l b{color:#2B6AF5}
img{position:absolute;right:20px;bottom:0;height:600px}</style>
<div class="l">COACH NGHĨA<b>.</b></div><h1>PT cho <b>dân văn phòng</b></h1><p>Từng ngồi code 10 năm. Giờ là PT. TP.HCM & online.</p><img src="${hero}">`);
await p.evaluate(() => document.fonts.ready);
await sharp(await p.screenshot()).jpeg({ quality: 84 }).toFile('public/assets/og.jpg');
await b.close();
console.log('Xong og.jpg');
