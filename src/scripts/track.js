// Dải thẻ cuộn ngang (.track): nút lùi/tiếp và thanh tiến độ. Nút và thanh nằm trong cùng <section>.
export function initTracks() {
  document.querySelectorAll('.track').forEach((t) => {
    const sec = t.closest('section'), bar = sec.querySelector('.track-bar i');
    const step = () => (t.firstElementChild?.offsetWidth || 300) + 18;
    sec.querySelectorAll('[data-dir]').forEach((b) => b.addEventListener('click', () => t.scrollBy({ left: step() * +b.dataset.dir, behavior: 'smooth' })));
    const upd = () => { const max = t.scrollWidth - t.clientWidth; if (bar) bar.style.width = `${Math.max(12, max > 0 ? ((t.scrollLeft + t.clientWidth) / t.scrollWidth) * 100 : 100)}%`; };
    t.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
    // data-auto: tự chạy từng thẻ, hết thì quay về đầu; dừng khi rê chuột, chạm hoặc focus
    if (!('auto' in t.dataset) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let hold = false, seen = false;
    ['pointerenter', 'touchstart', 'focusin'].forEach((e) => sec.addEventListener(e, () => (hold = true), { passive: true }));
    ['pointerleave', 'focusout'].forEach((e) => sec.addEventListener(e, () => (hold = false)));
    new IntersectionObserver(([e]) => (seen = e.isIntersecting)).observe(t);
    setInterval(() => {
      if (hold || !seen || document.hidden) return;
      const end = t.scrollLeft + t.clientWidth >= t.scrollWidth - 4;
      t.scrollTo({ left: end ? 0 : t.scrollLeft + step(), behavior: 'smooth' });
    }, 3500);
  });
}
