// Ảnh chia sẻ 1200×630 cho công cụ phân tích cơ thể: node tools/anh/og-co-the.mjs → public/assets/og-co-the.jpg
// Hình người vẽ bằng chính module của web (body-figure.js), đổi màu ở tokens.css thì chạy lại script này.
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
const tok = readFileSync('src/styles/tokens.css', 'utf8'), v = (k) => tok.match(new RegExp(`--${k}:\\s*([^;]+);`))[1].trim();
const f = (p) => `url(data:font/woff2;base64,${readFileSync(`node_modules/${p}`).toString('base64')})`;
const VI = 'unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9';
const img = (f) => `data:image/webp;base64,${readFileSync(`public/assets/3d/${f}.webp`).toString('base64')}`; // ảnh từ tools/3d/snap.cjs
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(`<style>@font-face{font-family:K;font-style:italic;font-weight:800;src:${f('@fontsource/kanit/files/kanit-vietnamese-800-italic.woff2')};${VI}}
@font-face{font-family:K;font-style:italic;font-weight:800;src:${f('@fontsource/kanit/files/kanit-latin-800-italic.woff2')};unicode-range:U+0000-00FF}
@font-face{font-family:V;font-weight:400 800;src:${f('@fontsource/be-vietnam-pro/files/be-vietnam-pro-vietnamese-600-normal.woff2')};${VI}}
@font-face{font-family:V;font-weight:400 800;src:${f('@fontsource/be-vietnam-pro/files/be-vietnam-pro-latin-600-normal.woff2')};unicode-range:U+0000-00FF}
:root{--accent:${v('accent')};--warn:${v('warn')};--gold:${v('gold')};--muted:${v('muted')};--text:${v('text')};--body:V}
body{margin:0;width:1200px;height:630px;overflow:hidden;position:relative;color:var(--text);font-family:V;background:radial-gradient(60% 80% at 78% 45%,rgba(63,135,229,.22),transparent 70%),radial-gradient(90% 100% at 85% 30%,${v('surface')},${v('bg')} 60%)}
body::before{content:"";position:absolute;inset:0;background:linear-gradient(rgba(238,241,245,.05) 1px,transparent 1px) 0 0/100% 24px,linear-gradient(90deg,rgba(238,241,245,.05) 1px,transparent 1px) 0 0/24px 100%;-webkit-mask:radial-gradient(45% 70% at 76% 50%,#000,transparent)}
.l{position:absolute;left:64px;top:58px;font:italic 800 30px K}.l b,h1 b{color:var(--accent)}
h1{position:absolute;left:64px;top:140px;margin:0;width:560px;font:italic 800 76px/1.08 K;text-transform:uppercase}
p{position:absolute;left:64px;top:390px;width:500px;margin:0;font-size:27px;line-height:1.45;color:var(--muted)}
.tag{position:absolute;left:64px;bottom:58px;display:flex;gap:10px}.tag span{padding:9px 16px;border-radius:99px;border:1px solid rgba(238,241,245,.2);font-size:19px;font-weight:600}
.fig{position:absolute;right:16px;top:20px;bottom:0;width:640px;display:flex;align-items:flex-end;justify-content:flex-end;gap:0}.fig img{height:94%;filter:drop-shadow(0 0 26px rgba(63,135,229,.4))}.fig .a{opacity:.5;height:84%}.ar{align-self:center;font:800 44px K;color:var(--accent);margin:0 -6px}
.bf-fig path{fill:url(#ogF);stroke:var(--accent);stroke-width:.55;stroke-linejoin:round}.bf-fig .bf-hair{fill:rgba(10,14,22,.88);stroke:var(--accent);stroke-width:.45}.bf-fig .bf-arm{stroke-width:.6;fill:rgba(20,40,70,.55)}
.bf-glow path{fill:none;stroke:var(--accent);stroke-width:1.6;opacity:.55}.bf-def path{fill:none;stroke:#8DBBF8;stroke-width:.42;stroke-linecap:round}.bf-def ellipse{fill:rgba(5,10,20,.55)}.bf-ghost path{fill:none;stroke:var(--gold);stroke-width:.6;stroke-dasharray:1.8 1.2}.bf-floor ellipse{fill:rgba(0,0,0,.42)}
.bf-lab path{stroke:var(--muted);stroke-width:.22;stroke-dasharray:.7 .7;fill:none}.bf-lab circle{fill:#fff}.bf-lab text{font:600 3.3px V;fill:var(--muted)}.bf-lab .v{font:800 4.6px V;fill:var(--text)}.bf-lab tspan{font-size:2.8px}
.bf-cap{font:700 2.9px V;letter-spacing:.3px;fill:var(--muted);text-anchor:middle}.bf-h path{stroke:var(--muted);stroke-width:.25;fill:none}.bf-h text{font:600 3.1px V;fill:var(--muted);text-anchor:middle}.bf-sweep{display:none}</style>
<div class="l">NGHĨA PT<b>.</b></div><h1>Phân tích<br><b>cơ thể</b></h1><p>Thấy dáng của bạn, kéo tới dáng mục tiêu. % mỡ, BMI, calo, macro trong một lần.</p>
<div class="tag"><span>3D</span><span>Miễn phí</span><span>Nam &amp; nữ</span></div><div class="fig"><img class="a" src="${img('hom-nay')}"><span class="ar">→</span><img class="b" src="${img('muc-tieu')}"></div>`);
await p.evaluate(() => document.fonts.ready);
await sharp(await p.screenshot()).jpeg({ quality: 85 }).toFile('public/assets/og-co-the.jpg');
await b.close();
console.log('Xong og-co-the.jpg');
