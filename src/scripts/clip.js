// Clip động tác (mp4 lặp, không tiếng) phủ lên ảnh tĩnh: chỉ tải khi cuộn tới, dừng khi khuất.
// Ai bật "giảm chuyển động" thì giữ ảnh tĩnh. In PDF luôn dùng ảnh tĩnh (xem tools.css).
const B = (document.documentElement.dataset.base || '').replace(/\/$/, '');
// Không gắn ?v=: clip/ảnh động tác hầu như không đổi, GitHub Pages tự kiểm tra lại sau 10 phút (ETag).
export const still = (id) => `${B}/assets/bai-tap/${id}.webp`;
export const clip = (id, alt, w, h) => `<span class="clip"><img src="${still(id)}" alt="${alt}" width="${w}" height="${h}" loading="lazy"><video data-src="${B}/assets/bai-tap/dong/${id}.mp4" muted loop playsinline preload="none" aria-hidden="true"></video></span>`;
import { KHO, KHO_CHU } from '../data/giao-an.js';
// Độ khó dạng sao: phần sáng = số sao, phần mờ = còn lại. Màn hình đọc: "Độ khó 3 trên 5, Vừa".
export const sao = (id) => { const n = KHO[id]; return n ? `<span class="sao" role="img" aria-label="Độ khó ${n} trên 5, ${KHO_CHU[n]}"><i>${'★'.repeat(n)}</i>${'★'.repeat(5 - n)}<small>${KHO_CHU[n]}</small></span>` : ''; };
let io;
export function initClips(root = document) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  io ||= new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => {
    if (!isIntersecting) return v.pause();
    if (!v.src) { v.src = v.dataset.src; v.addEventListener('playing', () => v.classList.add('on'), { once: true }); }
    v.play().catch(() => {});
  }), { rootMargin: '150px' });
  root.querySelectorAll('.clip video').forEach((v) => io.observe(v));
}
