// Lấy bài blog đã sắp xếp mới nhất trước; PER = số bài mỗi trang danh sách
import { getCollection } from 'astro:content';
export const PER = 12;
export const sortedPosts = async () => (await getCollection('blog')).sort((a, b) => b.data.date - a.data.date);
// Đường dẫn trang n của danh sách blog: trang 1 là /blog/, từ trang 2 là /blog/trang/<n>/
export const pageUrl = (n) => (n <= 1 ? '/blog/' : `/blog/trang/${n}/`);
