// Thanh tiến độ cuộn ở trang chủ. Tắt khi máy bật giảm chuyển động.
export function initFx() {
  const bar = document.getElementById('scrollBar');
  if (!bar || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const upd = () => (bar.style.transform = `scaleX(${scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)})`);
  addEventListener('scroll', upd, { passive: true }); upd();
}
