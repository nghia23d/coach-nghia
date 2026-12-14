// Chụp người 3D (hôm nay và mục tiêu, nền trong suốt) cho thẻ công cụ và ảnh chia sẻ:
// CHROME=<đường dẫn Chrome> node tools/3d/snap.cjs  (cần web đang chạy ở http://localhost:4329, vd. npx astro preview --port 4329)
const { chromium } = require('playwright-core');
const sharp = require('sharp');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 700, height: 900 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
  await p.goto((process.env.URL || 'http://localhost:4329') + '/cong-cu/co-the/', { waitUntil: 'networkidle' });
  await p.addStyleTag({ content: '*,*::before,*::after{background:transparent!important;box-shadow:none!important;border-color:transparent!important}' });
  await p.fill('[name=age]', '32'); await p.fill('[name=cm]', '172'); await p.fill('[name=kg]', '86'); await p.fill('[name=waist]', '98'); await p.fill('[name=neck]', '39');
  await p.waitForFunction(() => document.querySelector('.bf-card.is-3d')); await p.waitForTimeout(1500);
  for (const [t, f] of [[0, 'hom-nay'], [100, 'muc-tieu']]) {
    await p.$eval('#bfT', (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, t); await p.waitForTimeout(400);
    const png = await p.locator('.bf-3d').screenshot({ omitBackground: true });
    await sharp(png).trim().webp({ quality: 86, alphaQuality: 90 }).toFile(`public/assets/3d/${f}.webp`);
  }
  await b.close(); console.log('Xong ảnh 3D: public/assets/3d/hom-nay.webp, muc-tieu.webp');
})();
