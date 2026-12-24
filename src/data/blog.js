// Lấy bài blog đã sắp xếp mới nhất trước; PER = số bài mỗi trang danh sách
import { getCollection } from 'astro:content';
import { xepAnh } from './pose.js';
export const PER = 8;
export const sortedPosts = async () => xepAnh((await getCollection('blog')).sort((a, b) => b.data.date - a.data.date));
// Đường dẫn trang n của danh sách blog: trang 1 là /blog/, từ trang 2 là /blog/trang/<n>/
export const pageUrl = (n) => (n <= 1 ? '/blog/' : `/blog/trang/${n}/`);
// 3 bài nổi bật mới nhất hiện ở đầu trang 1 (bố cục cần đủ 3 bài, thiếu thì không hiện) và bị bỏ khỏi danh sách phân trang
// Trang nói với người ngồi văn phòng nên bài nổi bật thuộc "Dân văn phòng" đứng trước
export const noiBat = (posts) => { const vp = (p) => Number(p.data.category === 'dan-van-phong'); return posts.filter((p) => p.data.featured).sort((a, b) => vp(b) - vp(a)); };
export const topPosts = (posts) => { const f = noiBat(posts).slice(0, 3); return f.length === 3 ? f : []; };
