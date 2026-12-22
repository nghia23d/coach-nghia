// Ảnh chia sẻ mạng xã hội 1200×630: node tools/anh/og.mjs → public/assets/og.jpg
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
const f = (p) => `url(data:font/woff2;base64,${readFileSync(p).toString('base64')})`;
const hero = `data:image/webp;base64,${readFileSync('public/assets/nhan-vat/hero-ta.webp').toString('base64')}`;
const VI = 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9';
const A = 'src/styles/font/archivo', V = 'node_modules/@fontsource/be-vietnam-pro/files/be-vietnam-pro';
const css = readFileSync('src/styles/tokens.css', 'utf8'), mau = (k) => css.match(new RegExp(`--${k}:(#[0-9A-F]+)`, 'i'))[1];
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(`<style>
@font-face{font-family:A;font-weight:800;src:${f(`${A}-latin-800.woff2`)};unicode-range:U+0000-00FF}
@font-face{font-family:A;font-weight:800;src:${f(`${A}-vietnamese-800.woff2`)};unicode-range:${VI}}
@font-face{font-family:V;src:${f(`${V}-latin-500-normal.woff2`)};unicode-range:U+0000-00FF}
@font-face{font-family:V;src:${f(`${V}-vietnamese-500-normal.woff2`)};unicode-range:${VI}}
body{margin:0;width:1200px;height:630px;background:${mau('block')};color:#fff;font-family:V;position:relative;overflow:hidden}
h1{position:absolute;left:64px;top:170px;margin:0;font:800 78px/1.1 A;letter-spacing:-.03em;width:600px}
p{position:absolute;left:64px;top:470px;width:540px;font-size:29px;line-height:1.45;margin:0}.l{position:absolute;left:64px;top:60px;font:800 32px A}.l b{color:${mau('warm')}}
img{position:absolute;right:40px;top:30px;width:520px}</style>
<div class="l">Nghĩa PT<b>.</b></div><h1>PT cho dân văn&nbsp;phòng</h1><p>Từng ngồi code 10 năm. Giờ là PT.<br>TP.HCM và online.</p><img src="${hero}">`);
await p.evaluate(() => document.fonts.ready);
await sharp(await p.screenshot()).jpeg({ quality: 84 }).toFile('public/assets/og.jpg');
await b.close();
console.log('Xong og.jpg');
