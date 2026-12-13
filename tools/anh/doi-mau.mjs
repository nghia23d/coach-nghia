// Đổi màu nhấn trong ảnh (mặc định từ lime hue ~73° của ảnh AI) sang màu nhấn mới, giữ nguyên da, tóc, nền tối.
// Chỉ dịch hue của điểm ảnh trong dải vàng-xanh (50°–105°), mờ dần ở hai mép để không lộ viền.
// Dùng: node tools/anh/doi-mau.mjs <hue_mới> <vào> <ra>   (hoặc import { doiMau })
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
const SRC_HUE = 73;
export const ACCENT_HUE = 172; // màu nhấn #24E2C8 (src/styles/tokens.css); đổi màu thương hiệu thì sửa cả hai
// src: hue gốc cần dịch (mặc định lime 73° của ảnh AI mới); dải ảnh hưởng là src−23° … src+32°
// satK: nhân độ bão hòa trong dải (1 = giữ nguyên; < 1 = dịu màu)
export async function doiMau(input, output, hue, src = SRC_HUE, satK = 1) {
  const img = sharp(await readFile(input));
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  const ch = info.channels, d = hue - src, lo = src - 23, hi = src + 32;
  for (let i = 0; i < data.length; i += ch) {
    const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), c = max - min;
    if (c < 0.06 || max < 0.12) continue; // xám, đen: bỏ qua
    let h = max === r ? 60 * (((g - b) / c) % 6) : max === g ? 60 * ((b - r) / c + 2) : 60 * ((r - g) / c + 4);
    if (h < 0) h += 360;
    const w = h < lo || h > hi ? 0 : h < lo + 8 ? (h - lo) / 8 : h > hi - 10 ? (hi - h) / 10 : 1;
    if (!w) continue;
    const s = Math.min(1, (c / max) * (1 + (satK - 1) * w)), v = max; let nh = (h + d * w + 360) % 360;
    const k = (n) => { const kk = (n + nh / 60) % 6; return v - v * s * Math.max(0, Math.min(kk, 4 - kk, 1)); };
    data[i] = Math.round(k(5) * 255); data[i + 1] = Math.round(k(3) * 255); data[i + 2] = Math.round(k(1) * 255);
  }
  let out = sharp(data, { raw: { width: info.width, height: info.height, channels: ch } });
  const ext = output.split('.').pop();
  out = ext === 'webp' ? out.webp({ quality: 84 }) : ext === 'png' ? out.png() : out.jpeg({ quality: 88 });
  await out.toFile(output);
}
// Dùng: node tools/anh/doi-mau.mjs <hue> <vào> <ra>  |  node tools/anh/doi-mau.mjs --tat-ca  (đổi tại chỗ mọi ảnh của web và brand/)
if (process.argv[1]?.endsWith('doi-mau.mjs')) {
  if (process.argv[2] === '--tat-ca') {
    const { globSync } = await import('node:fs');
    const files = ['public/assets/**/*.{webp,png,jpg}', 'public/og.jpg', 'brand/**/*.{webp,png,jpg}'].flatMap((g) => globSync(g)).filter((f) => !f.includes('/bai-tap/'));
    // --tat-ca <hue_cũ> [satK]: đổi tại chỗ từ màu nhấn cũ sang ACCENT_HUE (vd. đổi thương hiệu 145 → 108: --tat-ca 145)
    const from = +process.argv[3] || SRC_HUE, satK = +process.argv[4] || 1;
    for (const f of files) await doiMau(f, f, ACCENT_HUE, from, satK);
    console.log(`Đã đổi màu ${files.length} ảnh.`);
  } else if (process.argv.length >= 5) await doiMau(process.argv[3], process.argv[4], +process.argv[2]);
}
