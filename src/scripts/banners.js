// Slider banner: tự chuyển 5 giây, dừng khi rê chuột/bấm vào, nút và chấm điều hướng, vuốt trên điện thoại (scroll-snap).
export function initBanners() {
  const t = document.getElementById('bnTrack'); if (!t) return;
  const dots = [...document.getElementById('bnDots').children], n = t.children.length;
  const cur = () => Math.round(t.scrollLeft / t.clientWidth);
  const go = (i) => t.scrollTo({ left: ((i + n) % n) * t.clientWidth });
  document.querySelectorAll('[data-bn]').forEach((b) => b.addEventListener('click', () => go(cur() + +b.dataset.bn)));
  dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
  t.addEventListener('scroll', () => dots.forEach((d, i) => (i === cur() ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current'))), { passive: true });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let paused = false;
  const box = t.parentElement;
  ['pointerenter', 'focusin', 'touchstart'].forEach((e) => box.addEventListener(e, () => (paused = true), { passive: true }));
  ['pointerleave', 'focusout'].forEach((e) => box.addEventListener(e, () => (paused = false)));
  setInterval(() => !paused && !document.hidden && go(cur() + 1), 5000);
}
