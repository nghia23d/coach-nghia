// Ảnh lazy: tải sớm khi còn cách màn hình 1,5 lần chiều cao (Safari mặc định tải quá sát, cuộn nhanh thấy ô trống)
export function initAnhSom() {
  if (!('IntersectionObserver' in window)) return;
  const pre = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && ((e.target.loading = 'eager'), pre.unobserve(e.target))), { rootMargin: '150% 0px' });
  document.querySelectorAll('img[loading=lazy]').forEach((i) => pre.observe(i));
}
