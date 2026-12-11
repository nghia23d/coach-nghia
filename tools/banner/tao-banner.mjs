// Banner mạng xã hội: node tools/banner/tao-banner.mjs → brand/banner/*.png
// Sửa chữ trong mảng BANNERS. Kích thước theo chuẩn từng nền tảng.
import { readFileSync, mkdirSync, existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import sharp from 'sharp';

const f = (p) => `url(data:font/woff2;base64,${readFileSync(`node_modules/${p}`).toString('base64')})`;
const img = (p) => `data:image/webp;base64,${readFileSync(`public/assets/${p}`).toString('base64')}`;
const logo = readFileSync('public/assets/favicon.svg', 'utf8');
const VN = 'unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9';
const LA = 'unicode-range:U+0000-00FF,U+2000-206F,U+2190-21FF';
const ico = (n, c = '#C8F031') => readFileSync(`node_modules/lucide-static/icons/${n}.svg`, 'utf8').replace(/<!--.*?-->/s, '').replace(/stroke="currentColor"/, `stroke="${c}"`).replace(/width="24" height="24"/, 'width="1.9em" height="1.9em"');
const photo = (p) => `data:image/jpeg;base64,${readFileSync(`brand/anh-goc/${p}`).toString('base64')}`;
const CSS = `
@font-face{font-family:O;font-weight:700;src:${f('@fontsource/oswald/files/oswald-vietnamese-700-normal.woff2')};${VN}}
@font-face{font-family:O;font-weight:700;src:${f('@fontsource/oswald/files/oswald-latin-700-normal.woff2')};${LA}}
@font-face{font-family:K;font-style:italic;font-weight:800;src:${f('@fontsource/kanit/files/kanit-vietnamese-800-italic.woff2')};${VN}}
@font-face{font-family:K;font-style:italic;font-weight:800;src:${f('@fontsource/kanit/files/kanit-latin-800-italic.woff2')};${LA}}
${[400, 700].map((w) => `@font-face{font-family:V;font-weight:${w};src:${f(`@fontsource/be-vietnam-pro/files/be-vietnam-pro-vietnamese-${w}-normal.woff2`)};${VN}}@font-face{font-family:V;font-weight:${w};src:${f(`@fontsource/be-vietnam-pro/files/be-vietnam-pro-latin-${w}-normal.woff2`)};${LA}}`).join('')}
*{box-sizing:border-box;margin:0}
#c{position:relative;overflow:hidden;background:radial-gradient(70% 80% at 85% 30%,#1c2607,#0A0C0A 65%);color:#F2F5EE;font-family:V}
#c::before{content:"";position:absolute;inset:0;background-image:linear-gradient(rgba(242,245,238,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(242,245,238,.05) 1px,transparent 1px);background-size:60px 60px}
.h{font:italic 800 1em/1.12 K;text-transform:uppercase}.h b{color:#C8F031;font-weight:800}
.brand{display:flex;align-items:center;gap:.5em;font:italic 800 1em K}.brand svg{width:1.6em;height:1.6em}.brand i{color:#C8F031;font-style:normal}
.btn{display:inline-flex;align-items:center;gap:.4em;padding:.55em 1.1em;border-radius:99px;background:#C8F031;color:#0A0C0A;font:700 1em V}
.muted{color:#A3A99E}.pill{display:inline-block;padding:.35em .9em;border-radius:99px;border:2px solid #C8F031;color:#C8F031;font:700 1em V}
.ab{position:absolute}
.ph{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(10,12,10,.0) 0%,rgba(10,12,10,.55) 45%,rgba(10,12,10,.92) 70%)}
.shade.l{background:linear-gradient(270deg,rgba(10,12,10,.0) 0%,rgba(10,12,10,.55) 45%,rgba(10,12,10,.92) 70%)}
.big{font:700 1em/1.04 O;text-transform:uppercase;letter-spacing:.005em}.big b{color:#C8F031;font-weight:700}
.feats{display:flex;gap:1.6em}.feats div{display:flex;align-items:center;gap:.55em;font:700 .8em/1.15 O;text-transform:uppercase}
.cta{display:inline-block;padding:.5em 1.4em;background:#C8F031;color:#0A0C0A;font:700 1em O;text-transform:uppercase;transform:skewX(-8deg)}`;
const BRAND = `<div class="brand">${logo}<span>COACH NGHĨA<i>.</i></span></div>`;
// Bộ xương tư thế (cùng toạ độ với mục Quét tư thế trên web)
const POSE = {
  bad: { head: [252, 126], ear: [241, 140], c7: [216, 160], sh: [224, 170], t8: [190, 206], l3: [196, 250], hip: [214, 276], knee: [290, 280], ank: [286, 344], elb: [242, 226], wri: [292, 212] },
  good: { head: [206, 92], ear: [204, 116], c7: [200, 140], sh: [201, 150], t8: [197, 200], l3: [201, 244], hip: [200, 272], knee: [276, 274], ank: [276, 344], elb: [226, 214], wri: [288, 204] },
};
const skel = (P, col, pain) => `<svg viewBox="130 60 200 300" style="width:100%;height:100%"><path d="M150 282H252M160 282V176M268 206H330" stroke="rgba(163,169,158,.4)" stroke-width="3" fill="none"/>
<path d="M${P.c7} Q${P.t8[0] - 8},${P.t8[1]} ${P.l3} T${P.hip}" stroke="${col}" stroke-width="5" fill="none" stroke-linecap="round"/>
${[['ear', 'c7'], ['sh', 'elb'], ['elb', 'wri'], ['hip', 'knee'], ['knee', 'ank']].map(([a, b]) => `<line x1="${P[a][0]}" y1="${P[a][1]}" x2="${P[b][0]}" y2="${P[b][1]}" stroke="${col}" stroke-width="4" stroke-linecap="round"/>`).join('')}
<circle cx="${P.head[0]}" cy="${P.head[1]}" r="21" fill="none" stroke="${col}" stroke-width="4"/>
${['ear', 'c7', 'sh', 't8', 'l3', 'hip', 'knee', 'ank', 'elb', 'wri'].map((k) => `<circle cx="${P[k][0]}" cy="${P[k][1]}" r="5" fill="#F2F5EE" stroke="${col}" stroke-width="3"/>`).join('')}
${pain ? ['c7', 'l3'].map((k) => `<circle cx="${P[k][0]}" cy="${P[k][1]}" r="14" fill="none" stroke="#FF5C7A" stroke-width="3"/>`).join('') : ''}</svg>`;

const BANNERS = [
  { file: 'facebook-cover', w: 1640, h: 624, html: `
    <div class="ab" style="left:90px;top:80px;font-size:30px">${BRAND}</div>
    <div class="ab h" style="left:90px;top:170px;font-size:88px;width:960px">PT cho <b>dân văn phòng</b></div>
    <p class="ab muted" style="left:90px;top:390px;font-size:30px;width:1000px">Từng ngồi code AI 10 năm. Giờ là PT. Kèm 1-1 TP.HCM & online.</p>
    <div class="ab" style="left:90px;top:470px;font-size:28px;display:flex;gap:16px"><span class="btn">Zalo 0907 754 718</span><span class="pill">Giáo án miễn phí</span></div>
    <img class="ab" src="${img('nhan-vat/hero.webp')}" style="right:80px;bottom:0;height:600px">` },
  { file: 'post-giao-an-mien-phi', w: 1080, h: 1080, html: `
    <div class="ab" style="left:80px;top:80px;font-size:30px">${BRAND}</div>
    <span class="ab pill" style="left:80px;top:190px;font-size:30px">MIỄN PHÍ · TẢI PDF</span>
    <div class="ab h" style="left:80px;top:280px;font-size:104px;width:920px">Giáo án<br><b>3 · 6 · 9</b> tháng</div>
    <ul class="ab" style="left:80px;top:610px;font-size:34px;list-style:none;padding:0;display:grid;gap:18px;width:560px">
      <li>✓ Lịch từng buổi, số hiệp, thời gian nghỉ</li><li>✓ Calo, đạm, thực đơn món Việt</li><li>✓ Theo giới tính, tuổi, thể trạng</li></ul>
    <span class="ab btn" style="left:80px;bottom:90px;font-size:32px">8 câu hỏi là xong →</span>
    <img class="ab" src="${img('nhan-vat/chi-tay.webp')}" style="right:20px;bottom:0;height:560px">` },
  { file: 'post-ngoi-8-tieng', w: 1080, h: 1080, html: `
    <div class="ab" style="left:80px;top:80px;font-size:30px">${BRAND}</div>
    <div class="ab h" style="left:80px;top:170px;font-size:96px;width:940px">Ngồi <b>8 tiếng</b>?<br>Cổ bạn đang gánh</div>
    <div class="ab" style="left:60px;top:440px;width:460px;height:470px;border:2px solid rgba(255,92,122,.5);border-radius:28px;background:rgba(255,92,122,.06)">${skel(POSE.bad, '#FF5C7A', true)}</div>
    <div class="ab" style="right:60px;top:440px;width:460px;height:470px;border:2px solid rgba(200,240,49,.5);border-radius:28px;background:rgba(200,240,49,.06)">${skel(POSE.good, '#C8F031')}</div>
    <p class="ab" style="left:90px;top:460px;font:700 26px V;color:#FF5C7A">15:30 · cổ cúi 51°</p><p class="ab" style="right:90px;top:460px;font:700 26px V;color:#C8F031">Sau khi tập</p>
    <p class="ab muted" style="left:80px;bottom:70px;font-size:28px;width:920px">Tập đúng 3 buổi/tuần. Kèm 1-1 TP.HCM & online · Zalo 0907 754 718</p>` },
  { file: 'story', w: 1080, h: 1920, html: `
    <div class="ab" style="left:90px;top:140px;font-size:36px">${BRAND}</div>
    <div class="ab h" style="left:90px;top:300px;font-size:128px;width:920px">Đứng dậy<br>khỏi ghế.<br><b>Nhắn mình.</b></div>
    <p class="ab muted" style="left:90px;top:840px;font-size:40px;width:880px">Kể mình nghe giờ làm, chỗ đau, mục tiêu. Không áp lực, cùng nhìn vào kết quả.</p>
    <span class="ab btn" style="left:90px;top:1060px;font-size:42px">Zalo 0907 754 718</span>
    <img class="ab" src="${img('nhan-vat/khoanh-tay.webp')}" style="right:40px;bottom:0;height:820px">` },
  { file: 'quang-cao-1200x628', w: 1200, h: 628, html: `
    <div class="ab" style="left:70px;top:60px;font-size:26px">${BRAND}</div>
    <div class="ab h" style="left:70px;top:140px;font-size:58px;width:740px">Không áp lực.<br><b>Đồng hành</b> từng tuần.</div>
    <p class="ab muted" style="left:70px;top:340px;font-size:26px;width:640px">PT từng là dân code. Giáo án theo giờ làm, ăn theo món bạn ăn ngoài.</p>
    <div class="ab" style="left:70px;top:470px;font-size:24px;display:flex;gap:14px"><span class="btn">Tư vấn qua Zalo</span><span class="pill">1-1 TP.HCM · Online</span></div>
    <img class="ab" src="${img('nhan-vat/hero.webp')}" style="right:40px;bottom:0;height:560px">` },
  // Banner ngang cho trang chủ (web: true → public/assets/banner/<file>.webp)
  { file: 'web-giao-an', web: true, w: 1600, h: 640, html: `
    <span class="ab pill" style="left:90px;top:90px;font-size:28px">MIỄN PHÍ · TẢI PDF</span>
    <div class="ab h" style="left:90px;top:170px;font-size:110px;width:900px">Giáo án<br><b>3 · 6 · 9</b> tháng</div>
    <span class="ab btn" style="left:90px;top:470px;font-size:32px">Tạo giáo án trong 1 phút →</span>
    <img class="ab" src="${img('nhan-vat/chi-tay.webp')}" style="right:120px;bottom:0;height:620px">` },
  { file: 'web-ngoi-8-tieng', web: true, w: 1600, h: 640, html: `
    <div class="ab h" style="left:90px;top:120px;font-size:96px;width:720px">Ngồi <b>8 tiếng</b>?<br>Cổ đang gánh<br><b>24 kg</b></div>
    <p class="ab muted" style="left:90px;top:500px;font-size:26px">*Ước tính theo mô hình Hansraj 2014 khi cúi cổ khoảng 50°</p>
    <div class="ab" style="left:820px;top:60px;width:340px;height:520px;border:2px solid rgba(255,92,122,.5);border-radius:28px;background:rgba(255,92,122,.06)">${skel(POSE.bad, '#FF5C7A', true)}</div>
    <div class="ab" style="left:1190px;top:60px;width:340px;height:520px;border:2px solid rgba(200,240,49,.5);border-radius:28px;background:rgba(200,240,49,.06)">${skel(POSE.good, '#C8F031')}</div>` },
  { file: 'web-dong-hanh', web: true, w: 1600, h: 640, html: `
    <div class="ab h" style="left:90px;top:130px;font-size:104px;width:900px">Không áp lực.<br><b>Đồng hành</b><br>từng tuần.</div>
    <div class="ab" style="left:90px;top:500px;font-size:28px;display:flex;gap:14px"><span class="btn">Tư vấn qua Zalo</span><span class="pill">1-1 TP.HCM · Online</span></div>
    <img class="ab" src="${img('nhan-vat/khoanh-tay.webp')}" style="right:120px;bottom:0;height:620px">` },
  // Banner ảnh thật kiểu poster (ảnh gốc ở brand/anh-goc/, nguồn ở brand/anh-goc/NGUON.md)
  ...[
    { file: 'web-1', img: '1-lift.jpg', side: 'r', h1: 'PT cho<br><b>dân văn phòng</b>', sub: 'Từng ngồi code AI 10 năm. Giờ là PT.', feats: [['dumbbell', 'Kèm 1-1<br>TP.HCM'], ['smartphone', 'Coaching<br>online'], ['clipboard-list', 'Giáo án<br>cá nhân hóa']], cta: 'Nhận giáo án miễn phí' },
    { file: 'web-2', img: '3-office.jpg', side: 'r', h1: 'Ngồi 8 tiếng?<br><b>Lưng đang trả giá</b>', sub: 'Đau lưng, mỏi cổ, bụng to dần. Sửa từ gốc.', feats: [['scan-line', 'Quét<br>tư thế'], ['activity', 'Giảm<br>đau mỏi'], ['calendar-check', '3 buổi<br>mỗi tuần']], cta: 'Xem cơ thể bạn đang gánh gì' },
    { file: 'web-3', img: '2-coach.jpg', side: 'l', h1: 'Không áp lực.<br><b>Đồng hành</b><br>từng tuần', sub: 'Nói chuyện bằng kết quả, không bằng KPI.', feats: [['message-circle', 'Check-in<br>qua Zalo'], ['chart-line', 'Chỉnh theo<br>số đo'], ['utensils', 'Ăn theo<br>món Việt']], cta: 'Tư vấn qua Zalo' },
    { file: 'web-4', img: '5-meal.jpg', side: 'r', h1: 'Ăn ngoài<br><b>vẫn giảm mỡ</b>', sub: 'Cơm tấm, phở, cơm văn phòng. Chọn đúng là được.', feats: [['flame', 'Tính<br>TDEE'], ['beef', 'Đủ<br>đạm'], ['ban', 'Không<br>nhịn đói']], cta: 'Tính calo miễn phí' },
  ].map((b) => ({ file: b.file, web: true, need: b.img, w: 1920, h: 760, html: () => `
    <img class="ph" src="${photo(b.img)}">
    <div class="shade ${b.side === 'l' ? 'l' : ''}"></div>
    <div class="ab" style="${b.side === 'l' ? 'left' : 'right'}:110px;top:70px;width:900px;text-align:${b.side === 'l' ? 'left' : 'right'}">
      <div style="font-size:30px;display:inline-block;margin-bottom:34px">${BRAND}</div>
      <div class="big" style="font-size:118px">${b.h1}</div>
      <p style="font:400 30px V;color:#D7DBD2;margin:22px 0 34px">${b.sub}</p>
      <div class="feats" style="font-size:34px;justify-content:${b.side === 'l' ? 'flex-start' : 'flex-end'}">${b.feats.map(([i, t]) => `<div>${ico(i)}<span>${t}</span></div>`).join('')}</div>
      <div style="margin-top:40px;font-size:34px"><span class="cta">${b.cta}</span></div>
    </div>` })),
];

mkdirSync('brand/banner', { recursive: true });
mkdirSync('public/assets/banner', { recursive: true });
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const p = await b.newPage();
for (const bn of BANNERS) {
  if (bn.need && !existsSync(`brand/anh-goc/${bn.need}`)) { console.log(`bỏ qua ${bn.file}: thiếu ảnh ${bn.need}`); continue; }
  await p.setViewportSize({ width: bn.w, height: bn.h });
  await p.setContent(`<!doctype html><meta charset="utf-8"><style>${CSS}</style><div id="c" style="width:${bn.w}px;height:${bn.h}px">${typeof bn.html === 'function' ? bn.html() : bn.html}</div>`);
  await p.evaluate(() => document.fonts.ready);
  const shot = sharp(await p.locator('#c').screenshot());
  await (bn.web ? shot.webp({ quality: 84 }).toFile(`public/assets/banner/${bn.file}.webp`) : shot.png({ compressionLevel: 9 }).toFile(`brand/banner/${bn.file}.png`));
}
await b.close();
console.log('Xong', BANNERS.length, 'banner → brand/banner/');
