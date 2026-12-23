// Dựng khung cho AI vẽ: mỗi dáng mẫu (MAU trong src/scripts/body-figure.js) sáu góc, đúng máy quay KHUNG trong tools/3d/body-view.js (đuôi tên file theo KHUNG.duoi).
//   npx astro dev --port 4330   (cửa sổ khác)   CHROME=<đường dẫn Chrome> node tools/3d/ve/khung.mjs [mã,mã…]     vd. nam-gay,nu-gia-sau
// Ra .cache/k/<mã>.png (khung màu, nền trong: để canh ảnh vẽ) và .cache/k/x-<mã>.jpg (đưa cho AI: khung xám, mặt mờ; hai góc chếch thì là bản nháp dán tấm da đã nướng từ bốn góc kia, nên AI vẽ mắt mũi, nếp áo trùng chỗ với các ảnh đã có)
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'node:fs';
const RA = new URL('./.cache/k/', import.meta.url).pathname, chi = process.argv[2]?.split(','), W = 1164, HH = 1745, X = 70, w = 1024, h = 1536; mkdirSync(RA, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: W, height: HH } }); p.on('pageerror', (e) => console.log('LỖI', String(e).slice(0, 300)));
await p.goto((process.env.URL || 'http://localhost:4330') + '/404/', { waitUntil: 'load' });
const ds = await p.evaluate(async ([W, HH]) => {
  document.body.innerHTML = ['hop', 'web'].map((i) => `<div id=${i} style="position:fixed;left:0;top:0;width:${W}px;height:${HH}px"></div>`).join('');
  window.F = await import('/src/scripts/body-figure.js'); const { KHUNG } = await import('/tools/3d/body-view.js'); window.api = await (await import('/tools/3d/ve/khung-3d.js')).mount3D(document.getElementById('hop')); window.web = await (await import('/tools/3d/ve/nhap-3d.js')).mount3D(document.getElementById('web'));
  return Object.entries(window.F.MAU).flatMap(([sex, L]) => L.flatMap((m, i) => KHUNG.duoi.map((q, k) => [`${sex}-${m[0]}${q}`, sex, i, KHUNG.goc[k], KHUNG.y[k]])));
}, [W, HH]);
for (const [ma, sex, i, quay, Y] of ds) {
  if (chi && !chi.includes(ma)) continue;
  const u = await p.evaluate(async ([sex, i, quay, W, HH, X, Y, w, h]) => { // Y: nhìn từ sau búi tóc cao hơn nên cắt cao lên
    const { MAU, dangMau } = window.F, D = window.api.dev, giau = () => D.scene.traverse((m) => { if (/Cylinder|Torus|Plane/.test(m.geometry?.type)) m.visible = false; });
    await window.api.set(dangMau(sex, MAU[sex][i], { nam: 172, nu: 160 }[sex]), null); window.api.at(0); D.turn(quay); D.view([0.5, 0]); await new Promise((r) => setTimeout(r, 150)); D.draw(); giau(); D.draw();
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(D.ren.domElement, -X, -Y, W, HH); return c.toDataURL('image/png');
  }, [sex, i, quay, W, HH, X, Y, w, h]);
  const mau = Buffer.from(u.split(',')[1], 'base64'); writeFileSync(`${RA}${ma}.png`, mau);
  if (/-cheo/.test(ma)) { // bản nháp
    const nhap = await p.evaluate(async ([sex, i, quay, W, HH, X, Y, w, h]) => {
      const { MAU, dangMau } = window.F, D = window.web.dev; D.turn(0.35); await window.web.set(dangMau(sex, MAU[sex][i], { nam: 172, nu: 160 }[sex]), null); window.web.at(0); D.draw(); await D.P.tai(D.P.ve[i], D.P.ve[i].mat.length - 1, D.ren); D.turn(quay); D.view([0.5, 0]); D.scene.traverse((m) => { if (/Cylinder|Torus|Plane/.test(m.geometry?.type)) m.visible = false; }); D.draw();
      const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h; x.fillStyle = 'rgb(180,184,190)'; x.fillRect(0, 0, w, h); x.drawImage(D.ren.domElement, -X, -Y, W, HH); return c.toDataURL('image/jpeg', 0.95);
    }, [sex, i, quay, W, HH, X, Y, w, h]); writeFileSync(`${RA}x-${ma}.jpg`, Buffer.from(nhap.split(',')[1], 'base64')); console.log(ma); continue;
  }
  // Khung xám: da về xám, quần áo giữ xanh, mặt làm mờ để AI tự vẽ mặt mới chứ không chép mặt búp bê của khung
  const { data: d } = await sharp(mau).raw().toBuffer({ resolveWithObject: true }), o = Buffer.alloc(w * h * 3), nen = [180, 184, 190];
  for (let k = 0; k < w * h; k++) { const [r, g, l, a] = [0, 1, 2, 3].map((c) => d[k * 4 + c]), y = Math.floor(k / w), vai = l > r * 1.25 && l > g * 1.12 && y > (sex === 'nu' ? 200 : 540), x = Math.min(255, (r * 0.3 + g * 0.59 + l * 0.11) * 0.95 + 40); for (let c = 0; c < 3; c++) o[k * 3 + c] = ((vai ? [r, g, l][c] : x) * a + nen[c] * (255 - a)) / 255; }
  const xam = sharp(o, { raw: { width: w, height: h, channels: 3 } }), lop = [];
  if (quay === 0.35) { let top = 0; while (![...Array(w).keys()].some((x) => d[(top * w + x) * 4 + 3] > 128)) top++; const hang = [...Array(w).keys()].filter((x) => d[((top + 80) * w + x) * 4 + 3] > 128), cx = Math.round((hang[0] + hang.at(-1)) / 2) + 4, R = [58, 80], [x0, y0] = [cx - R[0], top + 112 - R[1]];
    const mat = await sharp(o, { raw: { width: w, height: h, channels: 3 } }).extract({ left: x0, top: y0, width: R[0] * 2, height: R[1] * 2 }).blur(11).png().toBuffer(), mn = Buffer.from(`<svg width="${R[0] * 2}" height="${R[1] * 2}"><defs><radialGradient id="g"><stop offset=".72" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><ellipse cx="${R[0]}" cy="${R[1]}" rx="${R[0]}" ry="${R[1]}" fill="url(#g)"/></svg>`);
    lop.push({ input: await sharp(mat).ensureAlpha().composite([{ input: mn, blend: 'dest-in' }]).png().toBuffer(), left: x0, top: y0 }); }
  await xam.composite(lop).jpeg({ quality: 92 }).toFile(`${RA}x-${ma}.jpg`); console.log(ma);
}
await b.close();
