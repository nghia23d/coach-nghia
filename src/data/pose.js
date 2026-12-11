// Chọn ảnh nhân vật cho bài viết: theo pose khai báo, không có thì xoay vòng theo danh mục (ổn định theo slug)
import POSES from './nhan-vat.json';
export function poseOf(post) {
  if (post.data.pose) return post.data.pose;
  const pool = POSES.filter((p) => p.danhMuc.includes(post.data.category));
  const list = pool.length ? pool : POSES.filter((p) => p.id === 'khoanh-tay');
  const h = [...post.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return list[h % list.length].id;
}
