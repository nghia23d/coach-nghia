// Ảnh đội hình các dáng người, ghép từ tranh ở public/assets/nguoi/: node tools/3d/doi-hinh.mjs
// Ra: doi-hinh.webp (bảy dáng: trang /cong-cu/, ảnh chia sẻ og-co-the.jpg), doi-hinh-nho.webp (năm dáng, cho điện thoại), cùng thư mục đó
import sharp from 'sharp';
const A = new URL('../../public/assets/nguoi/', import.meta.url).pathname, PM = 500, H = 990, SAN = 930; // PM: điểm ảnh mỗi mét; SAN: mặt sàn ở hàng nào
const CAO = 1436, GIUA = 340, CHAN = 1503; // trong mỗi tranh: người cao bao nhiêu điểm ảnh, đứng ở cột nào, gót chân ở hàng nào
// Mỗi người: [tranh, cao (m), chỗ đứng (m), 1 = hàng sau]. Hàng sau lùi lên 7 cm, nhỏ hơn chút, ngả màu trời đêm. Người bên phải lấy góc chếch trái để quay mặt vào giữa
async function doiHinh(ten, rong, L) {
  const W = Math.round(rong * PM), lop = [];
  for (const [tranh, cao, px, sau] of L.sort((a, b) => (b[3] || 0) - (a[3] || 0))) {
    const k = ((PM * cao) / CAO) * (sau ? 0.95 : 1), w = Math.round(680 * k), x = Math.round(px * PM - GIUA * k), y = Math.round(SAN - (sau ? 0.07 * PM : 0) - CHAN * k), trai = Math.max(0, -x), tren = Math.max(0, -y);
    const nho = await sharp(`${A}${tranh}.webp`).resize(w).linear(sau ? [0.8, 0.8, 0.84, 1] : [1, 1, 1, 1], sau ? [2, 5, 16, 0] : [0, 0, 0, 0]).png().toBuffer({ resolveWithObject: true });
    lop.push({ input: await sharp(nho.data).extract({ left: trai, top: tren, width: Math.min(w - trai, W - Math.max(0, x)), height: Math.min(nho.info.height - tren, H - Math.max(0, y)) }).toBuffer(), left: Math.max(0, x), top: Math.max(0, y) });
  }
  await sharp({ create: { width: W, height: H, channels: 4, background: '#0000' } }).composite(lop).webp({ quality: 80, alphaQuality: 90 }).toFile(`${A}${ten}.webp`); console.log(ten, W, 'x', H);
}
await doiHinh('doi-hinh', 4.1, [['nam-gay', 1.74, 1.03, 1], ['nam-docon', 1.81, 2.05, 1], ['nu-gia-cheo', 1.58, 3.05, 1], ['nu-beophi', 1.61, 0.5], ['nam-vshape', 1.77, 1.55], ['nu-dongho-cheo', 1.65, 2.53], ['nam-beophi-cheo', 1.72, 3.56]]);
await doiHinh('doi-hinh-nho', 2.5, [['nam-gay', 1.74, 0.86, 1], ['nu-beophi-cheo', 1.61, 1.66, 1], ['nam-vshape', 1.77, 0.42], ['nu-dongho', 1.65, 1.24], ['nam-beophi-cheo', 1.72, 2.02]]);
