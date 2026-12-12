// Phần tử có [data-rv] hiện dần khi cuộn tới (CSS ở base.css). Bắt đầu từ trước khi vào màn hình một chút để không thấy khựng.
export function initReveal() {
  const els = document.querySelectorAll('[data-rv]');
  if (!('IntersectionObserver' in window)) return els.forEach((e) => e.classList.add('in'));
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))), { rootMargin: '0px 0px 20% 0px' });
  els.forEach((e) => io.observe(e));
  // Ảnh lazy: tải sớm khi còn cách màn hình 1,5 lần chiều cao (Safari mặc định tải quá sát, cuộn nhanh thấy ô trống)
  const pre = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && ((e.target.loading = 'eager'), pre.unobserve(e.target))), { rootMargin: '150% 0px' });
  document.querySelectorAll('img[loading=lazy]').forEach((i) => pre.observe(i));
}
