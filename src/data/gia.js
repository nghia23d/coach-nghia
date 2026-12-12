// Giá từ bang-gia.json (sửa trong Pages CMS, mọi chỗ trên web tự cập nhật). Dùng cả lúc build lẫn trong trình duyệt (scripts/bang-gia.js).
import G from './bang-gia.json';
export { G };
const K = G.kem11;
const tron = (n) => Math.round(n / 1000) * 1000;
/** 600000 → "600.000đ" */
export const vnd = (n) => `${tron(n).toLocaleString('vi-VN')}đ`;
/** 5000000 → "5 triệu", 4500000 → "4,5 triệu", dưới 1 triệu → "600.000đ" */
export const gon = (n) => (n >= 1e6 ? `${(Math.round(n / 1e5) / 10).toLocaleString('vi-VN')} triệu` : vnd(n));
/** Mốc giá áp cho số tháng cam kết (mốc lớn nhất có tuThang ≤ thang) */
export const mocCua = (thang) => [...K.moc].sort((a, b) => a.tuThang - b.tuThang).filter((m) => m.tuThang <= thang).pop() || K.moc[0];
/** Kèm 1-1: buoi/tuần, thang cam kết → giá tháng, giá buổi, tổng, tiết kiệm so với đóng lẻ từng tháng */
export function tinh(buoi, thang) {
  const i = Math.max(0, K.buoiTuan.indexOf(buoi));
  const moc = mocCua(thang);
  const giaThang = moc.giaThang[i];
  const le = mocCua(1).giaThang[i];
  return { moc, giaThang, giaBuoi: giaThang / (buoi * 4), soBuoi: buoi * 4, tong: giaThang * thang, tietKiem: (le - giaThang) * thang };
}
export const tuBuoi = Math.min(...K.moc.flatMap((m) => m.giaThang.map((g, i) => g / (K.buoiTuan[i] * 4))));
export const tuOnline = Math.min(...G.online.goi.map((g) => g.gia / g.thang));
