// Ảnh nhỏ cho danh sách bài (nho.webp, 480×360) cắt sát từ ảnh bìa nen.webp, để ở khung 104–150px vẫn nhận ra vật gì.
// Chạy sau khi thêm hoặc đổi nen.webp: `npm run bia-nho` (chỉ làm bài thiếu) hoặc `npm run bia-nho -- --lam-lai`.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import sharp from 'sharp';

const GOC = 'public/assets/blog', W = 480, H = 360, lamLai = process.argv.includes('--lam-lai');
const doVat = readFileSync('tools/anh/bia-do-vat.txt', 'utf8').split('\n').map((d) => d.split('|')[0]);

/** Khung quanh đồ vật: nền chỉ có chuyển màu êm, nên chỗ nào nhiều nét hoặc không ngả xanh là vật. */
async function khungDoVat(file, rong, cao) {
  const w = 240, h = Math.round((cao / rong) * w);
  const { data } = await sharp(file).resize(w, h).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const sang = (x, y) => { const i = (y * w + x) * 3; return data[i] * .3 + data[i + 1] * .59 + data[i + 2] * .11; };
  const cot = new Float64Array(w), hang = new Float64Array(h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = (y * w + x) * 3, net = Math.hypot(sang(x + 1, y) - sang(x - 1, y), sang(x, y + 1) - sang(x, y - 1));
    const am = Math.max(0, data[i] - data[i + 2] * .75);
    const d = Math.max(0, net - 5) + am * .5;
    cot[x] += d; hang[y] += d;
  }
  const mep = (a, p) => { const tong = a.reduce((s, v) => s + v, 0); let s = 0; for (let i = 0; i < a.length; i++) if ((s += a[i]) >= tong * p) return i; return a.length - 1; };
  const k = rong / w;
  return { x0: mep(cot, .03) * k, x1: mep(cot, .97) * k, y0: mep(hang, .02) * k, y1: mep(hang, .98) * k };
}

let n = 0;
for (const bai of readdirSync(GOC)) {
  const vao = `${GOC}/${bai}/nen.webp`, ra = `${GOC}/${bai}/nho.webp`;
  if (!existsSync(vao) || (existsSync(ra) && !lamLai)) continue;
  const { width: rong, height: cao } = await sharp(vao).metadata();
  let w = rong * .6, x = rong * .368, y = cao * .024; // ảnh có người: mặt và tay nằm ở nửa phải, phía trên
  const vat = doVat.includes(bai);
  if (vat) {
    const k = await khungDoVat(vao, rong, cao);
    w = Math.min(cao * W / H, Math.max(rong * .34, (k.x1 - k.x0) * 1.14, (k.y1 - k.y0) * 1.14 * W / H));
    x = (k.x0 + k.x1 - w) / 2; y = (k.y0 + k.y1 - w * H / W) / 2;
  }
  const h = w * H / W, kep = (v, max) => Math.round(Math.max(0, Math.min(v, max)));
  const cat = await sharp(vao).extract({ left: kep(x, rong - w), top: kep(y, cao - h), width: Math.floor(w), height: Math.floor(h) }).resize(W, H).removeAlpha().raw().toBuffer();
  if (vat) { // vật tối thì nâng sáng vừa đủ, vật đã sáng thì để yên
    const L = []; for (let i = 0; i < cat.length; i += 30) L.push(Math.max(cat[i], cat[i + 1]));
    L.sort((a, b) => a - b);
    const g = Math.min(2.1, Math.max(1, .5 / (L[Math.floor(L.length * .85)] / 255 + .01)));
    const bang = Uint8Array.from({ length: 256 }, (_, v) => Math.round(255 * (1 - (1 - v / 255) ** g)));
    for (let i = 0; i < cat.length; i++) cat[i] = bang[cat[i]];
  }
  await sharp(cat, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 78 }).toFile(ra); n++;
}
console.log(`Đã làm ${n} ảnh nhỏ`);
