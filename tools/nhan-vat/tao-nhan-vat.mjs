// Ảnh nhân vật cho các trang: node tools/nhan-vat/tao-nhan-vat.mjs → public/assets/nhan-vat/*.webp (nền trong suốt)
// Thêm dáng mới: thêm 1 dòng vào LIST. Cần Chrome (đặt CHROME=<đường dẫn> nếu chưa cài trình duyệt của Playwright).
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
const { peep } = createRequire(import.meta.url)('./peep.cjs');
const LIST = [
  // [tên file, dáng, mặt, có nền vòm phía sau, độ đậm người (buff, mặc định 0.88)]
  ['hero', 'SportyShirt', 'Smile', true],
  ['ban-lam-viec', 'MediumBW', 'Tired', true],
  ['khoanh-tay', 'SportyShirt', 'Driven', true],
  ['chi-tay', 'PointingFingerBW', 'Explaining', true],
  ['dien-thoai', 'Device', 'SmileBig', true],
  ['ca-phe', 'Coffee', 'Calm', true],
  ['avatar', 'SportyShirt', 'Smile', true],
  // Mẫu trước/sau cho trang Kết quả (minh họa, chưa có ảnh thật)
  ['truoc', 'SportyShirt', 'Tired', true, 1.32, '-200 20 1250 1250'],
  ['sau', 'SportyShirt', 'SmileBig', true, 0.86, '-200 20 1250 1250'],
];
mkdirSync('public/assets/nhan-vat', { recursive: true });
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const p = await b.newPage({ viewport: { width: 800, height: 900 } });
for (const [name, body, face, ring, buff, vb] of LIST) {
  const svg = peep({ body, face, ...(buff && { buff }) });
  await p.setContent(`<body style="margin:0;background:transparent"><div id="c" style="position:relative;width:800px;height:900px;overflow:hidden">
${ring ? '<div style="position:absolute;left:80px;right:80px;top:200px;bottom:0;border-radius:320px 320px 0 0;background:linear-gradient(180deg,#D6F75C,#A8CC1E)"></div>' : ''}${svg}</div>`);
  await p.evaluate((vb) => { const s = document.querySelector('#c svg'), g = s.getBBox(); s.setAttribute('viewBox', vb || [g.x - 20, g.y - 20, g.width + 40, Math.min(g.height, g.width * 1.3) + 20].join(' ')); s.setAttribute('preserveAspectRatio', 'xMidYMax meet'); s.style.cssText = 'position:absolute;z-index:1;inset:0 100px;width:calc(100% - 200px);height:100%'; }, vb);
  const png = await p.locator('#c').screenshot({ omitBackground: true });
  await sharp(png).resize(name === 'avatar' ? 400 : 700).webp({ quality: 86 }).toFile(`public/assets/nhan-vat/${name}.webp`);
}
await b.close();
console.log('Xong', LIST.length, 'ảnh nhân vật');
