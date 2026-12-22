// Lấy bài blog đã sắp xếp mới nhất trước; PER = số bài mỗi trang danh sách
import { getCollection } from 'astro:content';
import { xepAnh } from './pose.js';
export const PER = 8;
export const sortedPosts = async () => xepAnh((await getCollection('blog')).sort((a, b) => b.data.date - a.data.date));
// Đường dẫn trang n của danh sách blog: trang 1 là /blog/, từ trang 2 là /blog/trang/<n>/
export const pageUrl = (n) => (n <= 1 ? '/blog/' : `/blog/trang/${n}/`);
// 3 bài nổi bật mới nhất hiện ở đầu trang 1 (bố cục cần đủ 3 bài, thiếu thì không hiện) và bị bỏ khỏi danh sách phân trang
export const topPosts = (posts) => { const f = posts.filter((p) => p.data.featured).slice(0, 3); return f.length === 3 ? f : []; };
