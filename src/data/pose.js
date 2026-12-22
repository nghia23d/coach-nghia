// Chọn ảnh nhân vật cho bài viết. post.anh do xepAnh() gán theo thứ tự danh sách, để các bài nằm gần nhau không trùng ảnh.
import POSES from './nhan-vat.json';
const pool = (post) => { const l = POSES.filter((p) => p.danhMuc.includes(post.data.category)).map((p) => p.id); return l.length ? l : ['khoanh-tay']; };
export const poseOf = (post) => post.anh || post.data.pose || pool(post)[0];
// Ưu tiên pose ghi trong bài; vừa dùng trong 6 bài trước thì lấy ảnh cùng danh mục lâu chưa dùng nhất
export function xepAnh(posts) {
  const lan = {}; // ảnh → vị trí dùng gần nhất
  posts.forEach((post, i) => {
    const xa = (id) => i - (lan[id] ?? -99), khai = post.data.pose;
    post.anh = khai && xa(khai) > 6 ? khai : [...new Set([khai, ...pool(post)])].filter(Boolean).reduce((a, b) => (xa(b) > xa(a) ? b : a));
    lan[post.anh] = i;
  });
  return posts;
}
