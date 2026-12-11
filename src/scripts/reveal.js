// Phần tử có [data-rv] hiện dần khi cuộn tới (CSS ở base.css).
export function initReveal() {
  const els = document.querySelectorAll('[data-rv]');
  if (!els.length) return;
  if (!('IntersectionObserver' in window)) return els.forEach((e) => e.classList.add('in'));
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))), { rootMargin: '0px 0px -8% 0px' });
  els.forEach((e) => io.observe(e));
}
